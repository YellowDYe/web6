/*
  # Drop old balance triggers and functions
  
  1. Changes
    - Drop existing balance calculation triggers on invoices, expenses, incomes
    - Drop the old balance calculation functions
    - These will be replaced with simpler functions that skip transfers and reconciliation adjustments
  
  2. Purpose
    - Clean up the old complex balance system
    - Prepare for the new simplified system
*/

-- Drop triggers on invoices
DROP TRIGGER IF EXISTS trg_invoice_insert ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_update ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_delete ON invoices;

-- Drop triggers on expenses
DROP TRIGGER IF EXISTS trg_expense_insert ON expenses;
DROP TRIGGER IF EXISTS trg_expense_update ON expenses;
DROP TRIGGER IF EXISTS trg_expense_delete ON expenses;

-- Drop triggers on incomes
DROP TRIGGER IF EXISTS trg_income_insert ON incomes;
DROP TRIGGER IF EXISTS trg_income_update ON incomes;
DROP TRIGGER IF EXISTS trg_income_delete ON incomes;

-- Drop the balance calculation functions
DROP FUNCTION IF EXISTS handle_invoice_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_update() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_delete() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_update() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_delete() CASCADE;
DROP FUNCTION IF EXISTS handle_income_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_income_update() CASCADE;
DROP FUNCTION IF EXISTS handle_income_delete() CASCADE;

-- Drop the adjust_account_balance function if it exists
DROP FUNCTION IF EXISTS adjust_account_balance(text, numeric, timestamptz, uuid, text) CASCADE;

-- Drop the repair balance function
DROP FUNCTION IF EXISTS repair_all_account_balances() CASCADE;
