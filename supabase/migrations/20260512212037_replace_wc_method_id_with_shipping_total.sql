/*
  # Replace wc_method_id with shipping_total in woocommerce_shipping_mappings

  ## Summary
  Changes the shipping mapping match key from WooCommerce's method_id string
  (e.g. "flat_rate:3") to the numeric shipping_total amount (e.g. 100.00).
  This allows mappings like "$100.00 → Semanal" instead of "flat_rate:3 → Semanal".

  ## Changes
  - woocommerce_shipping_mappings table:
    - Truncate existing rows (they had wc_method_id strings; all mappings must be re-configured)
    - Drop old unique constraint and index on wc_method_id
    - Drop column wc_method_id
    - Add column shipping_total numeric(10,2) NOT NULL DEFAULT 0
    - Add unique constraint on shipping_total
    - Add index on shipping_total

  ## Notes
  - shipping_total = 0 is a valid mapping (free shipping)
  - All existing shipping mappings are cleared; admins must re-configure with amounts
*/

-- Clear existing rows so we can safely add the unique constraint
TRUNCATE TABLE woocommerce_shipping_mappings;

-- Drop old unique constraint and index
ALTER TABLE woocommerce_shipping_mappings
  DROP CONSTRAINT IF EXISTS woocommerce_shipping_mappings_wc_method_id_unique;

DROP INDEX IF EXISTS idx_woocommerce_shipping_mappings_wc_method_id;

-- Drop old column
ALTER TABLE woocommerce_shipping_mappings
  DROP COLUMN IF EXISTS wc_method_id;

-- Add new shipping_total column
ALTER TABLE woocommerce_shipping_mappings
  ADD COLUMN IF NOT EXISTS shipping_total numeric(10,2) NOT NULL DEFAULT 0;

-- Add unique constraint on shipping_total
ALTER TABLE woocommerce_shipping_mappings
  ADD CONSTRAINT woocommerce_shipping_mappings_shipping_total_unique
  UNIQUE (shipping_total);

-- Add index on shipping_total
CREATE INDEX IF NOT EXISTS idx_woocommerce_shipping_mappings_shipping_total
  ON woocommerce_shipping_mappings(shipping_total);
