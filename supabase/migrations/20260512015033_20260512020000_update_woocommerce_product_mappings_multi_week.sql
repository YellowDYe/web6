/*
  # Update woocommerce_product_mappings: multi-week support and delivery option

  ## Summary
  Replaces the `default_delivery_offset_days` column (no longer needed) with two new
  columns that allow each WooCommerce product mapping to span multiple consecutive weeks
  and to be associated with a delivery option.

  ## Changes to woocommerce_product_mappings

  ### New columns
  - `num_weeks` (integer, NOT NULL, DEFAULT 1, CHECK 1..4)
    How many consecutive weeks this product spans. A product mapped to 4 weeks will
    create 4 order_week rows — one for each of the next 4 upcoming weeks starting from
    the week determined by the cutoff rule.
  - `delivery_option_id` (text, nullable, FK → delivery_options.delivery_options_id)
    The delivery option associated with this product, used when generating the invoice
    line for shipping costs.

  ### Removed columns
  - `default_delivery_offset_days` — delivery date is now always the week's own start
    date (the Sunday), so an offset is unnecessary.

  ## Notes
  - Existing rows get `num_weeks = 1` (safe default — same behaviour as before).
  - The FK to delivery_options is nullable so existing mappings are not broken.
  - No data loss: the offset column held cosmetic scheduling info only.
*/

-- Add num_weeks column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_product_mappings' AND column_name = 'num_weeks'
  ) THEN
    ALTER TABLE woocommerce_product_mappings
      ADD COLUMN num_weeks integer NOT NULL DEFAULT 1
        CHECK (num_weeks >= 1 AND num_weeks <= 4);
  END IF;
END $$;

-- Add delivery_option_id column (nullable FK)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_product_mappings' AND column_name = 'delivery_option_id'
  ) THEN
    ALTER TABLE woocommerce_product_mappings
      ADD COLUMN delivery_option_id text
        REFERENCES delivery_options(delivery_options_id) ON DELETE SET NULL;
  END IF;
END $$;

-- Index for the new FK
CREATE INDEX IF NOT EXISTS idx_woocommerce_product_mappings_delivery_option_id
  ON woocommerce_product_mappings(delivery_option_id);

-- Remove the old offset column (no longer used)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_product_mappings' AND column_name = 'default_delivery_offset_days'
  ) THEN
    ALTER TABLE woocommerce_product_mappings
      DROP COLUMN default_delivery_offset_days;
  END IF;
END $$;
