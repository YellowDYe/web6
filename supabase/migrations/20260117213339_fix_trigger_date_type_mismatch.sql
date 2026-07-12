/*
  # Fix Trigger Date Type Mismatch
  
  ## Problem
  The handle_movement_insert_after function calls recalculate_account_balances
  with a timestamptz parameter, but the function expects a date parameter.
  This causes: "function recalculate_account_balances(text, timestamp with time zone) does not exist"
  
  ## Solution
  Cast the timestamptz to date when calling recalculate_account_balances
*/

-- Fix the after insert function to cast date properly
CREATE OR REPLACE FUNCTION handle_movement_insert_after()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
BEGIN
  -- Extract account_id and date based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;
    
    -- Only process paid invoices with a payment_date
    IF NEW.invoice_status != 'paid' OR NEW.payment_date IS NULL THEN
      RETURN NEW;
    END IF;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.expense_date;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.income_date;
  END IF;

  -- Skip if no bank account assigned
  IF v_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Recalculate balances for all subsequent movements
  -- Cast timestamptz to date to match function signature
  PERFORM recalculate_account_balances(v_account_id, v_movement_date::date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
