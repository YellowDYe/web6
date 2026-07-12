/*
  # Add test_mode to woocommerce_config

  Adds a boolean `test_mode` flag to the woocommerce_config table.

  When enabled, incoming webhook orders are logged to woocommerce_order_imports
  with a "test" status but no customer, order, or order_weeks records are created.
  This allows verifying webhook payloads without side effects.

  Also adds a "test" value to the status check constraint on woocommerce_order_imports.
*/

-- Add test_mode column to woocommerce_config
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_config' AND column_name = 'test_mode'
  ) THEN
    ALTER TABLE woocommerce_config ADD COLUMN test_mode boolean NOT NULL DEFAULT false;
  END IF;
END $$;

-- Extend the status check constraint on woocommerce_order_imports to allow 'test'
ALTER TABLE woocommerce_order_imports
  DROP CONSTRAINT IF EXISTS woocommerce_order_imports_status_check;

ALTER TABLE woocommerce_order_imports
  ADD CONSTRAINT woocommerce_order_imports_status_check
  CHECK (status IN ('pending_review', 'approved', 'failed', 'duplicate', 'test'));
