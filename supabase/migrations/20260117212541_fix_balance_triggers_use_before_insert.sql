/*
  # Fix Balance Calculation Triggers - Use BEFORE INSERT

  ## Problem
  - Current triggers are AFTER INSERT
  - AFTER INSERT triggers cannot modify the NEW record
  - balance_after_movement is being set but not saved to database
  - New expenses show NULL for balance_after_movement

  ## Solution
  - Change INSERT triggers from AFTER to BEFORE
  - BEFORE triggers can modify NEW before it's written to database
  - Keep UPDATE and DELETE as AFTER triggers (they don't modify NEW)

  ## Changes
  1. Drop existing INSERT triggers
  2. Recreate as BEFORE INSERT triggers
  3. Keep all trigger logic the same
  4. Keep UPDATE and DELETE triggers as AFTER
*/

-- Drop existing INSERT triggers
DROP TRIGGER IF EXISTS trg_invoice_balance_insert ON invoices;
DROP TRIGGER IF EXISTS trg_expense_balance_insert ON expenses;
DROP TRIGGER IF EXISTS trg_income_balance_insert ON incomes;

-- Recreate as BEFORE INSERT triggers so we can modify NEW
CREATE TRIGGER trg_invoice_balance_insert
  BEFORE INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

CREATE TRIGGER trg_expense_balance_insert
  BEFORE INSERT ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

CREATE TRIGGER trg_income_balance_insert
  BEFORE INSERT ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

-- Add comment explaining the trigger order
COMMENT ON TRIGGER trg_expense_balance_insert ON expenses IS 
  'BEFORE INSERT trigger that calculates and sets balance_after_movement before the row is written to the database';

COMMENT ON TRIGGER trg_invoice_balance_insert ON invoices IS 
  'BEFORE INSERT trigger that calculates and sets balance_after_movement before the row is written to the database';

COMMENT ON TRIGGER trg_income_balance_insert ON incomes IS 
  'BEFORE INSERT trigger that calculates and sets balance_after_movement before the row is written to the database';
