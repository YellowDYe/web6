/*
  # Add plan_discount_amount to invoices table

  1. Changes
    - Add `plan_discount_amount` column to `invoices` table
      - Type: numeric(10,2) to store monetary amounts with 2 decimal places
      - Default: 0 (no plan discount)
      - Not null constraint to ensure data integrity
      - Check constraint to ensure non-negative values

  2. Indexes
    - Create index on `plan_discount_amount` for queries filtering by plan discounts

  3. Purpose
    - Track plan-specific discounts separately from custom discounts
    - Enable accurate PayPal invoice calculations
    - Improve financial reporting and discount analytics
    - Maintain consistency between local invoice calculations and PayPal

  4. Notes
    - Existing invoices will have plan_discount_amount set to 0 by default
    - This field represents discounts applied based on meal plan quantity thresholds
    - Custom discounts (already tracked in custom_discount_amount) are applied after tax
    - Plan discounts reduce the taxable base (applied before tax calculation)
*/

-- Add plan_discount_amount column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'plan_discount_amount'
  ) THEN
    ALTER TABLE invoices ADD COLUMN plan_discount_amount numeric(10,2) DEFAULT 0 NOT NULL;
  END IF;
END $$;

-- Add check constraint to ensure plan_discount_amount is non-negative
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'invoices' AND constraint_name = 'invoices_plan_discount_positive'
  ) THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_plan_discount_positive CHECK (plan_discount_amount >= 0);
  END IF;
END $$;

-- Create index on plan_discount_amount for performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'invoices' AND indexname = 'invoices_plan_discount_idx'
  ) THEN
    CREATE INDEX invoices_plan_discount_idx ON invoices(plan_discount_amount) WHERE plan_discount_amount > 0;
  END IF;
END $$;