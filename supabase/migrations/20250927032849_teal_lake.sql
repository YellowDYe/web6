/*
  # Add custom discount field to invoices table

  1. Schema Changes
    - Add `custom_discount_amount` column to `invoices` table
    - Set default value to 0
    - Add constraint to ensure non-negative values

  2. Data Migration
    - Set existing invoices to have 0 custom discount amount

  3. Security
    - No RLS changes needed as invoices table already has proper policies
*/

-- Add custom_discount_amount column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'custom_discount_amount'
  ) THEN
    ALTER TABLE invoices ADD COLUMN custom_discount_amount numeric(10,2) DEFAULT 0 NOT NULL;
  END IF;
END $$;

-- Add constraint to ensure non-negative custom discount amounts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'invoices' AND constraint_name = 'invoices_custom_discount_positive'
  ) THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_custom_discount_positive CHECK (custom_discount_amount >= 0);
  END IF;
END $$;

-- Create index for custom discount queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'invoices' AND indexname = 'invoices_custom_discount_idx'
  ) THEN
    CREATE INDEX invoices_custom_discount_idx ON invoices(custom_discount_amount) WHERE custom_discount_amount > 0;
  END IF;
END $$;