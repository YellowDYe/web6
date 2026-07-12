/*
  # Drop shipday_order_id column from shipday_submissions

  ## Summary
  Removes the internal Shipday orderId field from the submissions table.
  Only shipday_order_number (which we control and set to the numeric part
  of our local order_id) is needed for matching orders between systems.

  ## Changes
  - Drops `shipday_order_id` (integer) from `shipday_submissions`

  ## Notes
  - shipday_order_number already stores the identifier we send to Shipday
    when creating an order (the numeric portion of the local order_id)
  - No data loss for tracking purposes: order_id + shipday_order_number
    is sufficient for all matching and linking needs
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'shipday_submissions' AND column_name = 'shipday_order_id'
  ) THEN
    ALTER TABLE shipday_submissions DROP COLUMN shipday_order_id;
  END IF;
END $$;
