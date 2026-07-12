/*
  # Drop Old Balance Triggers
  
  1. Problem
    - Old triggers still exist that try to UPDATE account_balances with current_balance column
    - These conflict with new history-based system
  
  2. Solution
    - Drop all old transfer-related triggers and functions
    - Keep only the new history triggers
*/

-- Drop old transfer triggers
DROP TRIGGER IF EXISTS trg_expense_insert ON expenses;
DROP TRIGGER IF EXISTS trg_expense_update ON expenses;
DROP TRIGGER IF EXISTS trg_expense_delete ON expenses;
DROP TRIGGER IF EXISTS trg_income_insert ON incomes;
DROP TRIGGER IF EXISTS trg_income_update ON incomes;
DROP TRIGGER IF EXISTS trg_income_delete ON incomes;
DROP TRIGGER IF EXISTS trg_invoice_insert ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_update ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_delete ON invoices;

-- Drop old functions
DROP FUNCTION IF EXISTS handle_expense_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_update() CASCADE;
DROP FUNCTION IF EXISTS handle_expense_delete() CASCADE;
DROP FUNCTION IF EXISTS handle_income_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_income_update() CASCADE;
DROP FUNCTION IF EXISTS handle_income_delete() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_update() CASCADE;
DROP FUNCTION IF EXISTS handle_invoice_delete() CASCADE;
