/*
  # Fix Typo in Update Trigger Function
  
  1. Bug Fix
    - Fix typo in handle_movement_update where OLD.income_date was assigned to v_old_account_id
    - Should be OLD.bank_account_id for incomes table
  
  2. Impact
    - This was preventing proper recalculation when income records were updated
    - Now all three tables (invoices, expenses, incomes) will properly recalculate on updates
*/

-- Replace the handle_movement_update function with the fix
CREATE OR REPLACE FUNCTION handle_movement_update()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_old_account_id text;
  v_recalc_date date;
BEGIN
  -- Extract account IDs based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;
    v_recalc_date := LEAST(OLD.invoice_date, NEW.invoice_date);
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;
    v_recalc_date := LEAST(OLD.expense_date, NEW.expense_date);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;  -- Fixed: was OLD.income_date
    v_recalc_date := LEAST(OLD.income_date, NEW.income_date);
  END IF;

  -- If bank account changed, recalculate both accounts
  IF v_old_account_id IS NOT NULL AND v_old_account_id != v_account_id THEN
    -- Clear balance from old account and recalculate
    IF TG_TABLE_NAME = 'invoices' THEN
      OLD.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'expenses' THEN
      OLD.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'incomes' THEN
      OLD.balance_after_movement := NULL;
    END IF;
    
    PERFORM recalculate_account_balances(v_old_account_id, v_recalc_date);
  END IF;

  -- Recalculate the current/new account
  IF v_account_id IS NOT NULL THEN
    PERFORM recalculate_account_balances(v_account_id, v_recalc_date);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
