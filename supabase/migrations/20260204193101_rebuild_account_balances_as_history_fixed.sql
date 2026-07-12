/*
  # Rebuild Account Balances as History Table
  
  1. Problem
    - Current design uses UPDATE which loses history
    - Version column doesn't help
    - Need every balance change as a new row
  
  2. Solution
    - Drop old account_balances table
    - Use account_balances_history as the main table
    - Current balance = latest row per account
    - Every movement inserts a new row
    - Simple, clean, full history
*/

-- Drop the old broken table
DROP TABLE IF EXISTS account_balances CASCADE;

-- Rename history table to be the main table
ALTER TABLE account_balances_history RENAME TO account_balances;

-- Drop the old trigger function
DROP FUNCTION IF EXISTS log_balance_change() CASCADE;

-- Remove unnecessary columns
ALTER TABLE account_balances 
  DROP COLUMN IF EXISTS version,
  DROP COLUMN IF EXISTS changed_by;

-- Rename column for consistency
ALTER TABLE account_balances 
  RENAME COLUMN changed_at TO created_at;

-- Create function to get current balance
CREATE OR REPLACE FUNCTION get_current_balance(p_account_id text)
RETURNS numeric AS $$
  SELECT new_balance
  FROM account_balances
  WHERE account_id = p_account_id
  ORDER BY created_at DESC
  LIMIT 1;
$$ LANGUAGE sql STABLE;

-- Create view for current balances (convenience)
CREATE OR REPLACE VIEW current_account_balances AS
SELECT DISTINCT ON (account_id)
  account_id,
  new_balance as current_balance,
  created_at as updated_at,
  movement_id,
  movement_table,
  movement_date,
  change_reason
FROM account_balances
ORDER BY account_id, created_at DESC;

-- Drop all old movement triggers
DROP TRIGGER IF EXISTS invoice_balance_trigger_after ON invoices;
DROP TRIGGER IF EXISTS expense_balance_trigger_after ON expenses;
DROP TRIGGER IF EXISTS income_balance_trigger_after ON incomes;
DROP TRIGGER IF EXISTS invoice_balance_trigger_before ON invoices;
DROP TRIGGER IF EXISTS expense_balance_trigger_before ON expenses;
DROP TRIGGER IF EXISTS income_balance_trigger_before ON incomes;

DROP FUNCTION IF EXISTS update_balance_after_invoice_insert() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_invoice_update() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_invoice_delete() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_expense_insert() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_expense_update() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_expense_delete() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_income_insert() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_income_update() CASCADE;
DROP FUNCTION IF EXISTS update_balance_after_income_delete() CASCADE;
DROP FUNCTION IF EXISTS adjust_account_balance(text, numeric, text, text, timestamptz) CASCADE;

-- New simple trigger function for invoices
CREATE OR REPLACE FUNCTION record_invoice_balance_change()
RETURNS TRIGGER AS $$
DECLARE
  v_current_balance numeric;
  v_new_balance numeric;
  v_change numeric;
BEGIN
  -- Only process paid invoices
  IF (TG_OP = 'INSERT' AND NEW.invoice_status = 'paid') OR
     (TG_OP = 'UPDATE' AND NEW.invoice_status = 'paid' AND (OLD.invoice_status != 'paid' OR OLD.total_amount != NEW.total_amount OR OLD.bank_account_id != NEW.bank_account_id)) THEN
    
    -- Get current balance
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    
    -- Calculate change
    IF TG_OP = 'INSERT' THEN
      v_change := NEW.total_amount;
    ELSIF TG_OP = 'UPDATE' AND OLD.bank_account_id = NEW.bank_account_id THEN
      v_change := NEW.total_amount;
      -- If invoice was already paid, subtract old amount first
      IF OLD.invoice_status = 'paid' THEN
        v_change := v_change - OLD.total_amount;
      END IF;
    ELSE
      v_change := NEW.total_amount;
    END IF;
    
    v_new_balance := v_current_balance + v_change;
    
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
      NEW.invoice_number,
      'invoices',
      NEW.payment_date,
      'invoice_payment'
    );
    
  ELSIF TG_OP = 'UPDATE' AND OLD.invoice_status = 'paid' AND NEW.invoice_status != 'paid' THEN
    -- Invoice unpaid - reverse the balance
    v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
    v_new_balance := v_current_balance - OLD.total_amount;
    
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
      -OLD.total_amount,
      OLD.invoice_number,
      'invoices',
      now(),
      'invoice_unpaid'
    );
    
  ELSIF TG_OP = 'DELETE' AND OLD.invoice_status = 'paid' THEN
    -- Invoice deleted - reverse the balance
    v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
    v_new_balance := v_current_balance - OLD.total_amount;
    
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
      -OLD.total_amount,
      OLD.invoice_number,
      'invoices',
      now(),
      'invoice_deleted'
    );
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- New simple trigger function for expenses
CREATE OR REPLACE FUNCTION record_expense_balance_change()
RETURNS TRIGGER AS $$
DECLARE
  v_current_balance numeric;
  v_new_balance numeric;
  v_change numeric;
BEGIN
  -- Skip transfers and reconciliation adjustments
  IF (NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true) AND TG_OP != 'DELETE' THEN
    RETURN NEW;
  END IF;
  
  IF TG_OP IN ('UPDATE', 'DELETE') AND (OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true) THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;
  
  IF TG_OP = 'INSERT' THEN
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    v_change := -NEW.expense_total;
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
      NEW.expense_id,
      'expenses',
      NEW.expense_date,
      'expense_recorded'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    
    -- If account changed, reverse from old account
    IF OLD.bank_account_id != NEW.bank_account_id THEN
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
        OLD.expense_id,
        'expenses',
        now(),
        'expense_moved'
      );
      
      -- Add to new account
      v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
      v_change := -NEW.expense_total;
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
        NEW.expense_id,
        'expenses',
        NEW.expense_date,
        'expense_moved'
      );
    ELSIF OLD.expense_total != NEW.expense_total THEN
      -- Amount changed
      v_change := OLD.expense_total - NEW.expense_total;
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
        NEW.expense_id,
        'expenses',
        NEW.expense_date,
        'expense_updated'
      );
    END IF;
    
  ELSIF TG_OP = 'DELETE' THEN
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
      OLD.expense_id,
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
$$ LANGUAGE plpgsql;

-- New simple trigger function for incomes
CREATE OR REPLACE FUNCTION record_income_balance_change()
RETURNS TRIGGER AS $$
DECLARE
  v_current_balance numeric;
  v_new_balance numeric;
  v_change numeric;
BEGIN
  -- Skip transfers and reconciliation adjustments
  IF (NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true) AND TG_OP != 'DELETE' THEN
    RETURN NEW;
  END IF;
  
  IF TG_OP IN ('UPDATE', 'DELETE') AND (OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true) THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;
  
  IF TG_OP = 'INSERT' THEN
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    v_change := NEW.income_amount;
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
      NEW.income_id,
      'incomes',
      NEW.payment_date,
      'income_recorded'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
    
    -- If account changed, reverse from old account
    IF OLD.bank_account_id != NEW.bank_account_id THEN
      v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
      v_new_balance := v_current_balance - OLD.income_amount;
      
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
        -OLD.income_amount,
        OLD.income_id,
        'incomes',
        now(),
        'income_moved'
      );
      
      -- Add to new account
      v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);
      v_change := NEW.income_amount;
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
        NEW.income_id,
        'incomes',
        NEW.payment_date,
        'income_moved'
      );
    ELSIF OLD.income_amount != NEW.income_amount THEN
      -- Amount changed
      v_change := NEW.income_amount - OLD.income_amount;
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
        NEW.income_id,
        'incomes',
        NEW.payment_date,
        'income_updated'
      );
    END IF;
    
  ELSIF TG_OP = 'DELETE' THEN
    v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
    v_new_balance := v_current_balance - OLD.income_amount;
    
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
      -OLD.income_amount,
      OLD.income_id,
      'incomes',
      now(),
      'income_deleted'
    );
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER invoice_balance_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION record_invoice_balance_change();

CREATE TRIGGER expense_balance_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION record_expense_balance_change();

CREATE TRIGGER income_balance_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION record_income_balance_change();
