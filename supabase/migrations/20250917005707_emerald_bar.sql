/*
  # Add supplier_category field to suppliers table

  1. Schema Changes
    - Add `supplier_category` column to `suppliers` table
    - Set default value to 'Otros' for existing records
    - Add check constraint to ensure valid category values

  2. Data Migration
    - Update existing suppliers with default category
    - Ensure data integrity with proper constraints

  3. Indexes
    - Add index on supplier_category for efficient filtering
*/

-- Add supplier_category column to suppliers table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'suppliers' AND column_name = 'supplier_category'
  ) THEN
    ALTER TABLE suppliers ADD COLUMN supplier_category text DEFAULT 'Otros' NOT NULL;
  END IF;
END $$;

-- Add check constraint for valid category values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'suppliers_category_check'
  ) THEN
    ALTER TABLE suppliers ADD CONSTRAINT suppliers_category_check 
    CHECK (supplier_category IN ('Alimentos', 'Empaques', 'Servicios', 'Bancarios', 'Renta', 'Gobierno', 'Consumibles', 'Activos', 'Otros'));
  END IF;
END $$;

-- Add index for efficient filtering by category
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'suppliers_category_idx'
  ) THEN
    CREATE INDEX suppliers_category_idx ON suppliers(supplier_category);
  END IF;
END $$;