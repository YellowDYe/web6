/*
  # Add wc_date_created column to woocommerce_order_imports

  1. Changes
    - `woocommerce_order_imports`
      - Add `wc_date_created` (timestamptz) — the order creation date from WooCommerce

  2. Backfill
    - Populate `wc_date_created` from `raw_payload->>'date_created'` for all existing rows

  3. Notes
    - This enables correct chronological sorting by the actual WooCommerce order date
      rather than the `imported_at` timestamp (which is identical for bulk imports)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_order_imports' AND column_name = 'wc_date_created'
  ) THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN wc_date_created timestamptz;
  END IF;
END $$;

-- Backfill from existing raw_payload
UPDATE woocommerce_order_imports
SET wc_date_created = (raw_payload->>'date_created')::timestamptz
WHERE wc_date_created IS NULL
  AND raw_payload->>'date_created' IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_woocommerce_order_imports_wc_date_created
  ON woocommerce_order_imports (wc_date_created DESC);
