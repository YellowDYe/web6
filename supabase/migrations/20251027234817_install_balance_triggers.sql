/*
  # Install Balance Calculation Triggers
  
  1. Trigger Installation
    - Install INSERT triggers on invoices, expenses, and incomes
    - Install UPDATE triggers on invoices, expenses, and incomes
    - Install DELETE triggers on invoices, expenses, and incomes
  
  2. Trigger Timing
    - BEFORE INSERT: Allows us to set the balance before the record is saved
    - AFTER UPDATE: Recalculates after the update is complete
    - AFTER DELETE: Recalculates after the deletion is complete
  
  3. Notes
    - Triggers only fire when bank_account_id is present
    - For invoices, only paid invoices affect balances
    - All triggers use the same handler functions for consistency
*/

-- Drop existing triggers if they exist (for idempotency)
DROP TRIGGER IF EXISTS trg_invoice_balance_insert ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_update ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_delete ON invoices;

DROP TRIGGER IF EXISTS trg_expense_balance_insert ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_update ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_delete ON expenses;

DROP TRIGGER IF EXISTS trg_income_balance_insert ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_update ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_delete ON incomes;

-- Install INSERT triggers (BEFORE INSERT to set balance before save)
CREATE TRIGGER trg_invoice_balance_insert
  BEFORE INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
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

-- Install UPDATE triggers (AFTER UPDATE to recalculate after changes)
CREATE TRIGGER trg_invoice_balance_update
  AFTER UPDATE ON invoices
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.invoice_date IS DISTINCT FROM NEW.invoice_date) OR
    (OLD.total_amount IS DISTINCT FROM NEW.total_amount) OR
    (OLD.invoice_status IS DISTINCT FROM NEW.invoice_status)
  )
  EXECUTE FUNCTION handle_movement_update();

CREATE TRIGGER trg_expense_balance_update
  AFTER UPDATE ON expenses
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.expense_date IS DISTINCT FROM NEW.expense_date) OR
    (OLD.expense_total IS DISTINCT FROM NEW.expense_total)
  )
  EXECUTE FUNCTION handle_movement_update();

CREATE TRIGGER trg_income_balance_update
  AFTER UPDATE ON incomes
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.income_date IS DISTINCT FROM NEW.income_date) OR
    (OLD.income_amount IS DISTINCT FROM NEW.income_amount)
  )
  EXECUTE FUNCTION handle_movement_update();

-- Install DELETE triggers (AFTER DELETE to recalculate remaining movements)
CREATE TRIGGER trg_invoice_balance_delete
  AFTER DELETE ON invoices
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL AND OLD.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

CREATE TRIGGER trg_expense_balance_delete
  AFTER DELETE ON expenses
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL AND OLD.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

CREATE TRIGGER trg_income_balance_delete
  AFTER DELETE ON incomes
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL AND OLD.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

-- Add helpful comment
COMMENT ON TRIGGER trg_invoice_balance_insert ON invoices IS 
  'Automatically calculates and sets balance_after_movement for new invoices';
COMMENT ON TRIGGER trg_expense_balance_insert ON expenses IS 
  'Automatically calculates and sets balance_after_movement for new expenses';
COMMENT ON TRIGGER trg_income_balance_insert ON incomes IS 
  'Automatically calculates and sets balance_after_movement for new incomes';
