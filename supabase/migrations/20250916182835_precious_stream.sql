/*
  # Add Financial Fields to Expenses Table

  1. New Columns
    - `expense_subtotal` (numeric) - Base amount before taxes
    - `expense_isr` (numeric) - Income tax (Impuesto Sobre la Renta)
    - `expense_iva_calculated` (numeric) - Calculated IVA amount
    - `expense_total_calculated` (numeric) - Final calculated amount (Subtotal + ISR + IVA)

  2. Changes
    - Add new financial calculation columns to expenses table
    - Set default values to maintain data consistency
    - Add check constraints to ensure positive values

  3. Notes
    - Existing `expense_iva` column remains for backward compatibility
    - New `expense_iva_calculated` provides more precise calculation
    - Total is auto-calculated from subtotal + ISR + IVA
*/

-- Add new financial fields to expenses table
DO $$
BEGIN
  -- Add expense_subtotal column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_subtotal'
  ) THEN
    ALTER TABLE expenses ADD COLUMN expense_subtotal NUMERIC(10,2) DEFAULT 0 NOT NULL;
  END IF;

  -- Add expense_isr column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_isr'
  ) THEN
    ALTER TABLE expenses ADD COLUMN expense_isr NUMERIC(10,2) DEFAULT 0 NOT NULL;
  END IF;

  -- Add expense_iva_calculated column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_iva_calculated'
  ) THEN
    ALTER TABLE expenses ADD COLUMN expense_iva_calculated NUMERIC(10,2) DEFAULT 0 NOT NULL;
  END IF;

  -- Add expense_total_calculated column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_total_calculated'
  ) THEN
    ALTER TABLE expenses ADD COLUMN expense_total_calculated NUMERIC(10,2) DEFAULT 0 NOT NULL;
  END IF;
END $$;

-- Add check constraints to ensure positive values
DO $$
BEGIN
  -- Check constraint for subtotal
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'expenses' AND constraint_name = 'expenses_subtotal_positive'
  ) THEN
    ALTER TABLE expenses ADD CONSTRAINT expenses_subtotal_positive CHECK (expense_subtotal >= 0);
  END IF;

  -- Check constraint for ISR
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'expenses' AND constraint_name = 'expenses_isr_positive'
  ) THEN
    ALTER TABLE expenses ADD CONSTRAINT expenses_isr_positive CHECK (expense_isr >= 0);
  END IF;

  -- Check constraint for calculated IVA
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'expenses' AND constraint_name = 'expenses_iva_calculated_positive'
  ) THEN
    ALTER TABLE expenses ADD CONSTRAINT expenses_iva_calculated_positive CHECK (expense_iva_calculated >= 0);
  END IF;

  -- Check constraint for calculated total
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'expenses' AND constraint_name = 'expenses_total_calculated_positive'
  ) THEN
    ALTER TABLE expenses ADD CONSTRAINT expenses_total_calculated_positive CHECK (expense_total_calculated >= 0);
  END IF;
END $$;

-- Create index for financial calculations
CREATE INDEX IF NOT EXISTS expenses_financial_fields_idx ON expenses (expense_subtotal, expense_isr, expense_iva_calculated, expense_total_calculated);

-- Update existing records to populate new fields based on current data
-- This assumes current expense_total represents the subtotal and expense_iva is the IVA amount
UPDATE expenses 
SET 
  expense_subtotal = COALESCE(expense_total, 0) - COALESCE(expense_iva, 0),
  expense_isr = 0,
  expense_iva_calculated = COALESCE(expense_iva, 0),
  expense_total_calculated = COALESCE(expense_total, 0)
WHERE expense_subtotal = 0 AND expense_total_calculated = 0;