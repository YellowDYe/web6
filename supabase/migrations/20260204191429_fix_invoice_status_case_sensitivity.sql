/*
  # Fix Invoice Status Case Sensitivity in Balance Triggers
  
  1. Problem
    - Triggers check for invoice_status = 'PAID' (uppercase)
    - Database stores invoice_status = 'paid' (lowercase)
    - Result: Triggers never fire, balances never update
  
  2. Solution
    - Update all invoice trigger functions to check for 'paid' (lowercase)
    - Affects: handle_invoice_insert(), handle_invoice_update(), handle_invoice_delete()
  
  3. Changes
    - Replace all 'PAID' with 'paid' in trigger conditions
    - No changes to account_balances data
*/

-- Function to handle invoice insert
CREATE OR REPLACE FUNCTION handle_invoice_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Only adjust balance if invoice is paid and has a bank account
  IF NEW.invoice_status = 'paid' AND NEW.bank_account_id IS NOT NULL THEN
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
  -- If status changed from paid to something else, reverse the balance change
  IF OLD.invoice_status = 'paid' AND NEW.invoice_status != 'paid' AND OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance - OLD.total_amount
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  -- If status changed to paid, apply the balance change
  IF OLD.invoice_status != 'paid' AND NEW.invoice_status = 'paid' AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.total_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  -- If amount changed while paid, adjust the difference
  IF OLD.invoice_status = 'paid' AND NEW.invoice_status = 'paid' AND 
     OLD.total_amount != NEW.total_amount AND NEW.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET 
      current_balance = current_balance - OLD.total_amount + NEW.total_amount,
      last_movement_date = COALESCE(NEW.payment_date, NEW.invoice_date),
      last_movement_id = NEW.id,
      last_movement_table = 'invoices'
    WHERE account_id = NEW.bank_account_id;
  END IF;
  
  -- If bank account changed while paid, move the balance
  IF OLD.invoice_status = 'paid' AND NEW.invoice_status = 'paid' AND 
     OLD.bank_account_id IS NOT NULL AND NEW.bank_account_id IS NOT NULL AND
     OLD.bank_account_id != NEW.bank_account_id THEN
    -- Reverse from old account
    UPDATE account_balances
    SET current_balance = current_balance - OLD.total_amount
    WHERE account_id = OLD.bank_account_id;
    
    -- Add to new account
    UPDATE account_balances
    SET 
      current_balance = current_balance + NEW.total_amount,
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
  -- Reverse the balance change if invoice was paid
  IF OLD.invoice_status = 'paid' AND OLD.bank_account_id IS NOT NULL THEN
    UPDATE account_balances
    SET current_balance = current_balance - OLD.total_amount
    WHERE account_id = OLD.bank_account_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;
