/*
  # Add Balance After Movement Columns
  
  1. Schema Changes
    - Add balance_after_movement column to invoices table
    - Add balance_after_movement column to expenses table
    - Add balance_after_movement column to incomes table
    - Create indexes for performance on the new columns
  
  2. Column Details
    - Type: numeric(15,2) to match account balance precision
    - Nullable: true (NULL for historical movements, populated going forward)
    - No default value (will be calculated by triggers)
  
  3. Indexes
    - Index on (bank_account_id, balance_after_movement) for each table
    - Helps with queries that need to find the latest balance for an account
*/

-- Add balance_after_movement to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'balance_after_movement'
  ) THEN
    ALTER TABLE invoices ADD COLUMN balance_after_movement numeric(15,2);
  END IF;
END $$;

-- Add balance_after_movement to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'balance_after_movement'
  ) THEN
    ALTER TABLE expenses ADD COLUMN balance_after_movement numeric(15,2);
  END IF;
END $$;

-- Add balance_after_movement to incomes table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'incomes' AND column_name = 'balance_after_movement'
  ) THEN
    ALTER TABLE incomes ADD COLUMN balance_after_movement numeric(15,2);
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_invoices_balance_after_movement 
ON invoices(bank_account_id, balance_after_movement) 
WHERE bank_account_id IS NOT NULL AND balance_after_movement IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_expenses_balance_after_movement 
ON expenses(bank_account_id, balance_after_movement) 
WHERE bank_account_id IS NOT NULL AND balance_after_movement IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_incomes_balance_after_movement 
ON incomes(bank_account_id, balance_after_movement) 
WHERE bank_account_id IS NOT NULL AND balance_after_movement IS NOT NULL;

-- Add helpful comments
COMMENT ON COLUMN invoices.balance_after_movement IS 
  'Account balance after this invoice transaction. Calculated automatically via triggers for movements going forward.';

COMMENT ON COLUMN expenses.balance_after_movement IS 
  'Account balance after this expense transaction. Calculated automatically via triggers for movements going forward.';

COMMENT ON COLUMN incomes.balance_after_movement IS 
  'Account balance after this income transaction. Calculated automatically via triggers for movements going forward.';
