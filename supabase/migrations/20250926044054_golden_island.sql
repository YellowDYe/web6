/*
  # Refactor Bank Accounts for Dynamic Movements

  1. Database Changes
    - Drop bank_account_movements table and related triggers
    - Add initial_balance and reconciliation_date to bank_accounts
    - Update existing accounts with current balance as initial balance
    - Remove account_balance column (will be calculated dynamically)

  2. Reconciliation Logic
    - initial_balance: Starting balance at reconciliation_date
    - reconciliation_date: Date from which movements are calculated
    - current_balance = initial_balance + sum(movements after reconciliation_date)

  3. Movement Sources
    - Invoices with invoice_status = 'paid' and bank_account_id not null
    - Expenses with bank_account_id not null
*/

-- Drop existing bank account movements table and triggers
DROP TRIGGER IF EXISTS update_bank_account_movements_updated_at ON bank_account_movements;
DROP FUNCTION IF EXISTS update_bank_account_movements_updated_at();
DROP TABLE IF EXISTS bank_account_movements;

-- Add reconciliation fields to bank_accounts
DO $$
BEGIN
  -- Add initial_balance column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bank_accounts' AND column_name = 'initial_balance'
  ) THEN
    ALTER TABLE bank_accounts ADD COLUMN initial_balance numeric(15,2) DEFAULT 0 NOT NULL;
  END IF;

  -- Add reconciliation_date column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bank_accounts' AND column_name = 'reconciliation_date'
  ) THEN
    ALTER TABLE bank_accounts ADD COLUMN reconciliation_date timestamptz DEFAULT now() NOT NULL;
  END IF;
END $$;

-- Update existing accounts: set initial_balance to current account_balance
-- and reconciliation_date to created_at
UPDATE bank_accounts 
SET 
  initial_balance = account_balance,
  reconciliation_date = created_at
WHERE initial_balance = 0 OR reconciliation_date IS NULL;

-- Drop the account_balance column as it will be calculated dynamically
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bank_accounts' AND column_name = 'account_balance'
  ) THEN
    ALTER TABLE bank_accounts DROP COLUMN account_balance;
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_invoices_bank_account_status 
ON invoices(bank_account_id, invoice_status) 
WHERE bank_account_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_expenses_bank_account 
ON expenses(bank_account_id) 
WHERE bank_account_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_dates 
ON invoices(invoice_date, created_at, updated_at);

CREATE INDEX IF NOT EXISTS idx_expenses_dates 
ON expenses(expense_date, created_at, updated_at);