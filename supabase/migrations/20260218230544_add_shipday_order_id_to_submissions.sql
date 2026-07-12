/*
  # Add Shipday Internal Order ID to Submissions

  ## Summary
  The Shipday assign endpoint (`PUT /orders/assign/{id}/{carrierId}`) requires the Shipday
  internal order ID (returned as `orderId` in the creation response), NOT the local order
  number. Previously the code was sending the local numeric order number (e.g., 1424) which
  caused 404 errors when trying to reassign orders to drivers.

  ## Changes

  ### Modified Tables
  - `shipday_submissions`
    - New column: `shipday_order_id` (bigint, nullable) — stores Shipday's internal order ID
      returned as `orderId` in the POST /orders response (e.g., 42743350)

  ## Backfill
  - Existing successful submissions are backfilled by reading the `orderId` value already
    stored in the `api_response` JSONB column

  ## Notes
  - Column is nullable to support old records that may not have this value
  - The `shipday_order_number` column (local numeric order number) is kept for reference
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'shipday_submissions' AND column_name = 'shipday_order_id'
  ) THEN
    ALTER TABLE shipday_submissions ADD COLUMN shipday_order_id bigint;
  END IF;
END $$;

UPDATE shipday_submissions
SET shipday_order_id = (api_response->>'orderId')::bigint
WHERE submission_status = 'success'
  AND api_response ? 'orderId'
  AND (api_response->>'orderId') IS NOT NULL
  AND shipday_order_id IS NULL;
