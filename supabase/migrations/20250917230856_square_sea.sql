/*
  # Add driver assignment to orders

  1. Schema Changes
    - Add `driver_id` column to `orders` table
    - Create foreign key constraint to `delivery_drivers` table
    - Add index for performance optimization

  2. Security
    - Maintain existing RLS policies on orders table
    - No additional security changes needed

  3. Data Integrity
    - Foreign key ensures only valid drivers can be assigned
    - Nullable column allows orders without assigned drivers
*/

-- Add driver_id column to orders table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'driver_id'
  ) THEN
    ALTER TABLE orders ADD COLUMN driver_id text;
  END IF;
END $$;

-- Add foreign key constraint to delivery_drivers table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'orders_driver_id_fkey'
  ) THEN
    ALTER TABLE orders 
    ADD CONSTRAINT orders_driver_id_fkey 
    FOREIGN KEY (driver_id) REFERENCES delivery_drivers(driver_id);
  END IF;
END $$;

-- Add index for driver_id column for better query performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'orders_driver_id_idx'
  ) THEN
    CREATE INDEX orders_driver_id_idx ON orders(driver_id);
  END IF;
END $$;