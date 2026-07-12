/*
  # Drop Old Complex Balance Triggers and Functions

  1. Actions
    - Drop all old balance calculation triggers from invoices, expenses, incomes
    - Drop all old balance calculation functions
    - Keep only the reconciliation-related functions
    - Keep balance_after_movement columns (as historical snapshots)

  2. Purpose
    - Remove the complex chronological recalculation system
    - Prepare for the new simple balance adjustment system
    - Clean up technical debt from the old approach
*/

-- Drop all invoice balance triggers
DROP TRIGGER IF EXISTS trg_invoice_balance_insert_before ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_insert_after ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_update_before ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_delete ON invoices;

-- Drop all expense balance triggers
DROP TRIGGER IF EXISTS trg_expense_balance_insert_before ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_insert_after ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_update_before ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_delete ON expenses;

-- Drop all income balance triggers
DROP TRIGGER IF EXISTS trg_income_balance_insert_before ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_insert_after ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_update_before ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_delete ON incomes;

-- Drop old balance calculation functions
DROP FUNCTION IF EXISTS handle_invoice_balance_insert_before() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_balance_insert_after() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_balance_update_before() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_balance_delete() CASCADE;

DROP FUNCTION IF EXISTS handle_expense_balance_insert_before() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_balance_insert_after() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_balance_update_before() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_balance_delete() CASCADE;

DROP FUNCTION IF EXISTS handle_income_balance_insert_before() CASCADE;
DROP FUNCTION IF EXISTS handle_income_balance_insert_after() CASCADE;
DROP FUNCTION IF EXISTS handle_income_balance_update_before() CASCADE;
DROP FUNCTION IF EXISTS handle_income_balance_delete() CASCADE;

-- Drop complex recalculation functions
DROP FUNCTION IF EXISTS recalculate_account_balance_from_reconciliation(text) CASCADE;
DROP FUNCTION IF EXISTS repair_all_account_balances() CASCADE;
DROP FUNCTION IF EXISTS get_balance_before_movement(text, timestamptz, uuid) CASCADE;

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Dropped all old balance triggers and functions';
  RAISE NOTICE 'System is ready for new simple balance tracking';
END $$;
