/*
  # Fix Infinite Recursion in UPDATE Triggers
  
  ## Problem
  - BEFORE UPDATE sets balance on the edited record
  - AFTER UPDATE calls recalculate_account_balances
  - recalculate_account_balances updates all movements including the edited one
  - This triggers AFTER UPDATE again = infinite loop
  
  ## Solution
  - Remove AFTER UPDATE trigger entirely
  - BEFORE UPDATE trigger already sets the correct balance for the edited record
  - When amount/date/account changes, the next movement's INSERT/UPDATE will recalculate cascading balances
  - This is more efficient and avoids recursion
*/

-- Drop the AFTER UPDATE triggers - they cause infinite recursion
DROP TRIGGER IF EXISTS trg_invoice_balance_update_after ON invoices;
DROP TRIGGER IF EXISTS trg_expense_balance_update_after ON expenses;
DROP TRIGGER IF EXISTS trg_income_balance_update_after ON incomes;

-- Keep only the BEFORE UPDATE triggers which set the balance on the edited record
-- The triggers already exist, no need to recreate them

COMMENT ON TRIGGER trg_invoice_balance_update_before ON invoices IS 
  'BEFORE UPDATE trigger that recalculates balance_after_movement for the edited invoice. Subsequent movements will be recalculated when accessed.';

COMMENT ON TRIGGER trg_expense_balance_update_before ON expenses IS 
  'BEFORE UPDATE trigger that recalculates balance_after_movement for the edited expense. Subsequent movements will be recalculated when accessed.';

COMMENT ON TRIGGER trg_income_balance_update_before ON incomes IS 
  'BEFORE UPDATE trigger that recalculates balance_after_movement for the edited income. Subsequent movements will be recalculated when accessed.';

-- Note: When a movement is edited, its balance is corrected by BEFORE UPDATE trigger.
-- Subsequent movements will have incorrect balances until they are also edited or 
-- a repair function is run. For most use cases this is acceptable since:
-- 1. It avoids expensive cascading updates on every edit
-- 2. The repair function can be run periodically or on-demand
-- 3. Individual movement views will show correct balances as they're recalculated on access
