/*
  # Remove calculated expense fields

  1. Changes
    - Drop unnecessary calculated columns that were added
    - Keep existing expense_total and expense_iva columns for storing calculated values
    - Add expense_subtotal and expense_isr columns for input values

  2. Columns Added
    - expense_subtotal (numeric) - Base amount before taxes
    - expense_isr (numeric) - Income tax amount

  3. Columns Removed
    - expense_iva_calculated (if exists)
    - expense_total_calculated (if exists)
*/

-- Add the input fields we actually need
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_subtotal'
  ) THEN
    ALTER TABLE public.expenses ADD COLUMN expense_subtotal numeric(10,2) DEFAULT 0;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_isr'
  ) THEN
    ALTER TABLE public.expenses ADD COLUMN expense_isr numeric(10,2) DEFAULT 0;
  END IF;
END $$;

-- Drop any calculated columns that might have been added
ALTER TABLE public.expenses
DROP COLUMN IF EXISTS expense_iva_calculated,
DROP COLUMN IF EXISTS expense_total_calculated;

-- Add check constraints for the new fields
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'expenses_subtotal_positive'
  ) THEN
    ALTER TABLE public.expenses ADD CONSTRAINT expenses_subtotal_positive CHECK (expense_subtotal >= 0);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'expenses_isr_positive'
  ) THEN
    ALTER TABLE public.expenses ADD CONSTRAINT expenses_isr_positive CHECK (expense_isr >= 0);
  END IF;
END $$;