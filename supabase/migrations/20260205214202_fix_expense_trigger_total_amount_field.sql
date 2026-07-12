/*
  # Fix Expense Balance Trigger - Wrong Field Name
  
  ## Problem
  The `record_expense_balance_change()` trigger function references `NEW.total_amount`
  and `OLD.total_amount`, but the expenses table uses `expense_total` field instead.
  
  This causes a database error when creating expenses:
  "record 'new' has no field 'total_amount'"
  
  ## Solution
  Update the function to use the correct field name: `expense_total`
  
  ## Changes
  - Replace all references to `NEW.total_amount` with `NEW.expense_total`
  - Replace all references to `OLD.total_amount` with `OLD.expense_total`
*/

CREATE OR REPLACE FUNCTION record_expense_balance_change()
RETURNS TRIGGER AS $$
DECLARE
  v_current_balance numeric;
  v_new_balance numeric;
  v_change numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Get current balance
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    
    -- Calculate change (expenses decrease balance)
    v_change := -NEW.expense_total;
    v_new_balance := v_current_balance + v_change;
    
    -- Check if this is a transfer (skip if it is)
    IF NEW.is_transfer THEN
      RETURN NEW;
    END IF;
    
    -- Insert new balance record
    INSERT INTO account_balances (
      account_id,
      previous_balance,
      new_balance,
      balance_change,
      movement_id,
      movement_table,
      movement_date,
      change_reason
    ) VALUES (
      NEW.bank_account_id,
      v_current_balance,
      v_new_balance,
      v_change,
      NEW.id,
      'expenses',
      NEW.expense_date,
      'expense_recorded'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Skip if this is a transfer
    IF NEW.is_transfer OR OLD.is_transfer THEN
      RETURN NEW;
    END IF;
    
    -- Only process if relevant fields changed
    IF OLD.expense_total != NEW.expense_total OR OLD.bank_account_id != NEW.bank_account_id OR OLD.expense_date != NEW.expense_date THEN
      v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
      
      IF OLD.bank_account_id = NEW.bank_account_id THEN
        -- Same account - calculate net change
        v_change := -(NEW.expense_total - OLD.expense_total);
      ELSE
        -- Different account - full amount for new account
        v_change := -NEW.expense_total;
      END IF;
      
      v_new_balance := v_current_balance + v_change;
      
      INSERT INTO account_balances (
        account_id,
        previous_balance,
        new_balance,
        balance_change,
        movement_id,
        movement_table,
        movement_date,
        change_reason
      ) VALUES (
        NEW.bank_account_id,
        v_current_balance,
        v_new_balance,
        v_change,
        NEW.id,
        'expenses',
        NEW.expense_date,
        'expense_updated'
      );
    END IF;
    
  ELSIF TG_OP = 'DELETE' THEN
    -- Skip if this is a transfer
    IF OLD.is_transfer THEN
      RETURN OLD;
    END IF;
    
    -- Expense deleted - reverse the balance (add back the expense)
    v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
    v_new_balance := v_current_balance + OLD.expense_total;
    
    INSERT INTO account_balances (
      account_id,
      previous_balance,
      new_balance,
      balance_change,
      movement_id,
      movement_table,
      movement_date,
      change_reason
    ) VALUES (
      OLD.bank_account_id,
      v_current_balance,
      v_new_balance,
      OLD.expense_total,
      OLD.id,
      'expenses',
      now(),
      'expense_deleted'
    );
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public';
