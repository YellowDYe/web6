/*
  # Create Simplified Movement Triggers
  
  1. Changes
    - Create simple functions to adjust account balances for real movements
    - Skip transfers (is_transfer = true)
    - Skip reconciliation adjustments (is_reconciliation_adjustment = true)
    - Handle invoices, expenses, and incomes
  
  2. Purpose
    - Only real movements affect balances
    - Transfers and reconciliations are handled separately
    - Simpler, more maintainable code
*/

-- Function to handle invoice insert
CREATE OR REPLACE FUNCTION handle_invoice_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Only adjust balance if invoice is PAID and has a bank account
  IF NEW.invoice_status = 'PAID' AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.invoice_total,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
    
    -- Create entry if account doesn't exist in account_balances
    INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
    VALUES (NEW.bank_account_id, NEW.invoice_total, COALESCE(NEW.payment_date, NEW.invoice_date), NEW.id, 'invoices')
    ON CONFLICT (account_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle invoice update
CREATE OR REPLACE FUNCTION handle_invoice_update()
RETURNS TRIGGER AS $$
BEGIN
  -- If status changed from PAID to something else, reverse the balance change
  IF OLD.invoice_status = 'PAID' AND NEW.invoice_status != 'PAID' AND OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance - OLD.invoice_total
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  -- If status changed to PAID, apply the balance change
  IF OLD.invoice_status != 'PAID' AND NEW.invoice_status = 'PAID' AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.invoice_total,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  -- If amount changed while PAID, adjust the difference
  IF OLD.invoice_status = 'PAID' AND NEW.invoice_status = 'PAID' AND 
     OLD.invoice_total != NEW.invoice_total AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance - OLD.invoice_total + NEW.invoice_total,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle invoice delete
CREATE OR REPLACE FUNCTION handle_invoice_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Reverse the balance change if invoice was PAID
  IF OLD.invoice_status = 'PAID' AND OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance - OLD.invoice_total
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Function to handle expense insert
CREATE OR REPLACE FUNCTION handle_expense_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Adjust balance (expense decreases balance)
  IF NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance - NEW.expense_total,
      last_movement_date = NEW.expense_date,
      last_movement_id = NEW.id,
      last_movement_table = 'expenses'
    WHERE account_id = NEW.bank_account_id;
    
    -- Create entry if account doesn't exist in account_balances
    INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
    VALUES (NEW.bank_account_id, -NEW.expense_total, NEW.expense_date, NEW.id, 'expenses')
    ON CONFLICT (account_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle expense update
CREATE OR REPLACE FUNCTION handle_expense_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Also skip if OLD was a transfer or reconciliation adjustment
  IF OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Reverse old amount and apply new amount
  IF NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + OLD.expense_total - NEW.expense_total,
      last_movement_date = NEW.expense_date,
      last_movement_id = NEW.id,
      last_movement_table = 'expenses'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle expense delete
CREATE OR REPLACE FUNCTION handle_expense_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true THEN
    RETURN OLD;
  END IF;
  
  -- Reverse the balance change (add back the expense amount)
  IF OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance + OLD.expense_total
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Function to handle income insert
CREATE OR REPLACE FUNCTION handle_income_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Adjust balance (income increases balance)
  IF NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.income_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.income_date),
      last_movement_id = NEW.id,
      last_movement_table = 'incomes'
    WHERE account_id = NEW.bank_account_id;
    
    -- Create entry if account doesn't exist in account_balances
    INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
    VALUES (NEW.bank_account_id, NEW.income_amount, COALESCE(NEW.payment_date, NEW.income_date), NEW.id, 'incomes')
    ON CONFLICT (account_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle income update
CREATE OR REPLACE FUNCTION handle_income_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF NEW.is_transfer = true OR NEW.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Also skip if OLD was a transfer or reconciliation adjustment
  IF OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true THEN
    RETURN NEW;
  END IF;
  
  -- Reverse old amount and apply new amount
  IF NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance - OLD.income_amount + NEW.income_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.income_date),
      last_movement_id = NEW.id,
      last_movement_table = 'incomes'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle income delete
CREATE OR REPLACE FUNCTION handle_income_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip if this is a transfer or reconciliation adjustment
  IF OLD.is_transfer = true OR OLD.is_reconciliation_adjustment = true THEN
    RETURN OLD;
  END IF;
  
  -- Reverse the balance change (subtract back the income amount)
  IF OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance - OLD.income_amount
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for invoices
CREATE TRIGGER trg_invoice_insert
  AFTER INSERT ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_insert();

CREATE TRIGGER trg_invoice_update
  AFTER UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_update();

CREATE TRIGGER trg_invoice_delete
  AFTER DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_delete();

-- Create triggers for expenses
CREATE TRIGGER trg_expense_insert
  AFTER INSERT ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_insert();

CREATE TRIGGER trg_expense_update
  AFTER UPDATE ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_update();

CREATE TRIGGER trg_expense_delete
  AFTER DELETE ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_delete();

-- Create triggers for incomes
CREATE TRIGGER trg_income_insert
  AFTER INSERT ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_insert();

CREATE TRIGGER trg_income_update
  AFTER UPDATE ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_update();

CREATE TRIGGER trg_income_delete
  AFTER DELETE ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_delete();
