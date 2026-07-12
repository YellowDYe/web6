/*
  # Add is_test flag to customers and orders

  ## Summary
  Adds a boolean `is_test` column to both the `customers` and `orders` tables
  to mark records created during WooCommerce test-mode processing. These records
  are visually separated in the admin UI and can be safely deleted without
  affecting real production data.

  ## Changes
  - `customers`: new column `is_test boolean DEFAULT false NOT NULL`
  - `orders`: new column `is_test boolean DEFAULT false NOT NULL`

  ## Notes
  - All existing rows default to false (no data loss or disruption)
  - Indexes added so the admin query "WHERE is_test = true" stays fast
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'customers' AND column_name = 'is_test'
  ) THEN
    ALTER TABLE customers ADD COLUMN is_test boolean NOT NULL DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'is_test'
  ) THEN
    ALTER TABLE orders ADD COLUMN is_test boolean NOT NULL DEFAULT false;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_customers_is_test ON customers (is_test) WHERE is_test = true;
CREATE INDEX IF NOT EXISTS idx_orders_is_test ON orders (is_test) WHERE is_test = true;
