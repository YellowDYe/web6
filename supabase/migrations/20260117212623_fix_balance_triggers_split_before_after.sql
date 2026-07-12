/*
  # Fix Balance Triggers - Split BEFORE and AFTER Logic

  ## Problem
  - BEFORE INSERT trigger calls recalculate_account_balances
  - But new record isn't in database yet during BEFORE INSERT
  - Subsequent movements get incorrect starting balance

  ## Solution
  - Split trigger logic into two functions:
    1. BEFORE INSERT: Calculate and set NEW.balance_after_movement
    2. AFTER INSERT: Recalculate subsequent movements
  
  ## Changes
  1. Create new function: handle_movement_insert_before (sets balance only)
  2. Create new function: handle_movement_insert_after (recalculates subsequent)
  3. Update BEFORE INSERT triggers to use _before function
  4. Add AFTER INSERT triggers to use _after function
*/

-- Function to calculate balance before insert (doesn't recalculate subsequent)
CREATE OR REPLACE FUNCTION handle_movement_insert_before()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
BEGIN
  -- Extract account_id, date, and amount based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;
    v_amount := NEW.total_amount;
    
    -- Only process paid invoices with a payment_date
    IF NEW.invoice_status != 'paid' OR NEW.payment_date IS NULL THEN
      RETURN NEW;
    END IF;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.expense_date;
    v_amount := -NEW.expense_total;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.income_date;
    v_amount := NEW.income_amount;
  END IF;

  -- Skip if no bank account assigned
  IF v_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Find the most recent balance before this movement
  SELECT balance_after_movement INTO v_previous_balance
  FROM (
    SELECT balance_after_movement, payment_date as movement_date, created_at
    FROM invoices
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND payment_date IS NOT NULL
      AND (payment_date < v_movement_date OR (payment_date = v_movement_date AND created_at < NEW.created_at))
      AND invoice_status = 'paid'
    UNION ALL
    SELECT balance_after_movement, expense_date as movement_date, created_at
    FROM expenses
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (expense_date < v_movement_date OR (expense_date = v_movement_date AND created_at < NEW.created_at))
    UNION ALL
    SELECT balance_after_movement, income_date as movement_date, created_at
    FROM incomes
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
  ) movements
  ORDER BY movement_date DESC, created_at DESC
  LIMIT 1;

  -- If no previous balance found, use account's initial balance
  IF v_previous_balance IS NULL THEN
    v_previous_balance := get_account_starting_balance(v_account_id);
  END IF;

  -- Calculate new balance
  v_new_balance := v_previous_balance + v_amount;

  -- Set the balance on the new record
  IF TG_TABLE_NAME = 'invoices' THEN
    NEW.balance_after_movement := v_new_balance;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    NEW.balance_after_movement := v_new_balance;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    NEW.balance_after_movement := v_new_balance;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to recalculate subsequent movements after insert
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
  -- Now the new movement is in the database and will be included
  PERFORM recalculate_account_balances(v_account_id, v_movement_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop all existing INSERT triggers
DROP TRIGGER IF EXISTS trg_invoice_balance_insert ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_insert_after ON invoices;
DROP TRIGGER IF EXISTS trg_expense_balance_insert ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_insert_after ON expenses;
DROP TRIGGER IF EXISTS trg_income_balance_insert ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_insert_after ON incomes;

-- Create BEFORE INSERT triggers (set balance on NEW)
CREATE TRIGGER trg_invoice_balance_insert_before
  BEFORE INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_before();

CREATE TRIGGER trg_expense_balance_insert_before
  BEFORE INSERT ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_before();

CREATE TRIGGER trg_income_balance_insert_before
  BEFORE INSERT ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_before();

-- Create AFTER INSERT triggers (recalculate subsequent movements)
CREATE TRIGGER trg_invoice_balance_insert_after
  AFTER INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

CREATE TRIGGER trg_expense_balance_insert_after
  AFTER INSERT ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

CREATE TRIGGER trg_income_balance_insert_after
  AFTER INSERT ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

-- Add helpful comments
COMMENT ON FUNCTION handle_movement_insert_before IS 
  'BEFORE INSERT trigger function that calculates and sets balance_after_movement on the NEW record';

COMMENT ON FUNCTION handle_movement_insert_after IS 
  'AFTER INSERT trigger function that recalculates balances for all subsequent movements';
