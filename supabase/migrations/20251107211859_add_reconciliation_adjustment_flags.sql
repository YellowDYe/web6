/*
  # Add Reconciliation Adjustment Flags to Expenses and Incomes

  1. New Columns
    - Add `is_reconciliation_adjustment` to expenses table
      - Boolean flag to identify expenses created by reconciliation process
      - Defaults to false for regular expenses
      - Set to true for reconciliation adjustment expenses
    
    - Add `is_reconciliation_adjustment` to incomes table
      - Boolean flag to identify incomes created by reconciliation process
      - Defaults to false for regular incomes
      - Set to true for reconciliation adjustment incomes

  2. Updates
    - Mark existing reconciliation-related expenses and incomes
    - Find expenses with "Conciliación" concept and adjustment-related descriptions
    - Find incomes with reconciliation-related descriptions

  3. Indexes
    - Add indexes on new flags for efficient filtering in reports
    - Improves performance when excluding reconciliation adjustments

  4. Impact
    - Financial reports will exclude these flagged records
    - Bank account movements will continue to include them
    - Reconciliation history remains unchanged
    - Maintains accounting accuracy while separating operational vs adjustment transactions
*/

-- Add is_reconciliation_adjustment column to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'is_reconciliation_adjustment'
  ) THEN
    ALTER TABLE expenses ADD COLUMN is_reconciliation_adjustment boolean NOT NULL DEFAULT false;
  END IF;
END $$;

-- Add is_reconciliation_adjustment column to incomes table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'incomes' AND column_name = 'is_reconciliation_adjustment'
  ) THEN
    ALTER TABLE incomes ADD COLUMN is_reconciliation_adjustment boolean NOT NULL DEFAULT false;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_expenses_is_reconciliation 
  ON expenses(is_reconciliation_adjustment);

CREATE INDEX IF NOT EXISTS idx_incomes_is_reconciliation 
  ON incomes(is_reconciliation_adjustment);

-- Mark existing reconciliation-related expenses
-- These are expenses with the "Conciliación" concept and reconciliation-related descriptions
UPDATE expenses
SET is_reconciliation_adjustment = true
WHERE expense_concept_id IN (
  SELECT expense_concept_id 
  FROM expense_concepts 
  WHERE expense_concept_name = 'Conciliación'
)
AND (
  expense_name ILIKE '%ajuste por conciliación%'
  OR expense_name ILIKE '%conciliación de cuenta%'
);

-- Mark existing reconciliation-related incomes
-- These are incomes with reconciliation-related descriptions
UPDATE incomes
SET is_reconciliation_adjustment = true
WHERE (
  income_description ILIKE '%ajuste por conciliación%'
  OR income_description ILIKE '%conciliación de cuenta%'
);

-- Add helpful comments
COMMENT ON COLUMN expenses.is_reconciliation_adjustment IS 
  'Flag to identify expenses created by bank account reconciliation process. These should be excluded from financial reports but included in bank balance calculations.';

COMMENT ON COLUMN incomes.is_reconciliation_adjustment IS 
  'Flag to identify incomes created by bank account reconciliation process. These should be excluded from financial reports but included in bank balance calculations.';
