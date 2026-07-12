/*
  # Fix Invoice Trigger Column Name Error
  
  1. Problem
    - Trigger functions reference `invoice_total` column
    - Actual column name in invoices table is `total_amount`
    - Causes error: "record 'old' has no field 'invoice_total'"
  
  2. Solution
    - Update all invoice trigger functions to use `total_amount`
    - Affects: handle_invoice_insert(), handle_invoice_update(), handle_invoice_delete()
  
  3. Changes
    - Replace OLD.invoice_total with OLD.total_amount
    - Replace NEW.invoice_total with NEW.total_amount
*/

-- Function to handle invoice insert
CREATE OR REPLACE FUNCTION handle_invoice_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Only adjust balance if invoice is PAID and has a bank account
  IF NEW.invoice_status = 'PAID' AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.total_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
    
    -- Create entry if account doesn't exist in account_balances
    INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
    VALUES (NEW.bank_account_id, NEW.total_amount, COALESCE(NEW.payment_date, NEW.invoice_date), NEW.id, 'invoices')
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
    SET current_balance = current_balance - OLD.total_amount
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  -- If status changed to PAID, apply the balance change
  IF OLD.invoice_status != 'PAID' AND NEW.invoice_status = 'PAID' AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.total_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  -- If amount changed while PAID, adjust the difference
  IF OLD.invoice_status = 'PAID' AND NEW.invoice_status = 'PAID' AND 
     OLD.total_amount != NEW.total_amount AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance - OLD.total_amount + NEW.total_amount,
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
    SET current_balance = current_balance - OLD.total_amount
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;