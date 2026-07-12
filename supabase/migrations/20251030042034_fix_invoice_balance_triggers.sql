/*
  # Fix Invoice Balance Calculation Triggers
  
  1. Problem Identified
    - All 335 paid invoices have NULL balance_after_movement
    - The handle_movement_insert trigger has a race condition
    - It calls recalculate_account_balances DURING the INSERT (line 217)
    - This tries to recalculate before the current record is committed
    
  2. Solution
    - Simplify the BEFORE INSERT trigger to ONLY calculate the current movement's balance
    - Remove the recalculate_account_balances call from BEFORE INSERT
    - Create a separate AFTER INSERT trigger to handle subsequent movement updates
    - This eliminates the race condition
    
  3. Changes
    - Drop and recreate handle_movement_insert without the problematic recalculate call
    - Add new handle_movement_insert_after function for AFTER INSERT trigger
    - Update all three tables (invoices, expenses, incomes) with new triggers
    
  4. Notes
    - Existing NULL balances will be fixed by a separate repair migration
    - New movements will be calculated correctly going forward
*/

-- Drop existing BEFORE INSERT triggers
DROP TRIGGER IF EXISTS trg_invoice_balance_insert ON invoices;
DROP TRIGGER IF EXISTS trg_expense_balance_insert ON expenses;
DROP TRIGGER IF EXISTS trg_income_balance_insert ON incomes;

-- Recreate the handle_movement_insert function WITHOUT the recalculate call
CREATE OR REPLACE FUNCTION handle_movement_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date date;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
BEGIN
  -- Extract account_id, date, and amount based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.invoice_date;
    v_amount := NEW.total_amount;
    
    -- Only process paid invoices
    IF NEW.invoice_status != 'paid' THEN
      NEW.balance_after_movement := NULL;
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
    NEW.balance_after_movement := NULL;
    RETURN NEW;
  END IF;

  -- Find the most recent balance before this movement
  SELECT balance_after_movement INTO v_previous_balance
  FROM (
    SELECT balance_after_movement, invoice_date as movement_date, created_at
    FROM invoices
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (invoice_date < v_movement_date OR (invoice_date = v_movement_date AND created_at < NEW.created_at))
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

-- Create new AFTER INSERT trigger function to handle subsequent movements
CREATE OR REPLACE FUNCTION handle_movement_insert_after()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date date;
BEGIN
  -- Extract account_id and date based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.invoice_date;
    
    -- Only process if paid and has a balance
    IF NEW.invoice_status != 'paid' OR NEW.balance_after_movement IS NULL THEN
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
  PERFORM recalculate_account_balances(v_account_id, v_movement_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Reinstall BEFORE INSERT triggers (calculate current movement only)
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

-- Install new AFTER INSERT triggers (recalculate subsequent movements)
CREATE TRIGGER trg_invoice_balance_insert_after
  AFTER INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

CREATE TRIGGER trg_expense_balance_insert_after
  AFTER INSERT ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

CREATE TRIGGER trg_income_balance_insert_after
  AFTER INSERT ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.balance_after_movement IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert_after();

-- Add helpful comments
COMMENT ON FUNCTION handle_movement_insert IS 
  'BEFORE INSERT trigger: Calculates balance_after_movement for the current movement only';

COMMENT ON FUNCTION handle_movement_insert_after IS 
  'AFTER INSERT trigger: Recalculates balances for subsequent movements after the new movement is committed';

COMMENT ON TRIGGER trg_invoice_balance_insert_after ON invoices IS 
  'Recalculates subsequent movement balances after new invoice is inserted';

COMMENT ON TRIGGER trg_expense_balance_insert_after ON expenses IS 
  'Recalculates subsequent movement balances after new expense is inserted';

COMMENT ON TRIGGER trg_income_balance_insert_after ON incomes IS 
  'Recalculates subsequent movement balances after new income is inserted';
