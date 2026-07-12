/*
  # Fix Balance Calculation for Expense Updates

  ## Problem
  - When editing an expense, the balance_after_movement remains NULL
  - UPDATE triggers only recalculate subsequent movements
  - The edited record itself doesn't get its balance recalculated
  
  ## Solution
  - Split UPDATE triggers into BEFORE and AFTER (like INSERT triggers)
  - BEFORE UPDATE: Recalculate and set balance on the record being edited
  - AFTER UPDATE: Recalculate all subsequent movements
  
  ## Changes
  1. Create handle_movement_update_before function
  2. Rename existing handle_movement_update to handle_movement_update_after
  3. Drop existing UPDATE triggers
  4. Create new BEFORE UPDATE triggers
  5. Create new AFTER UPDATE triggers
*/

-- Create BEFORE UPDATE function that recalculates the balance for the edited record
CREATE OR REPLACE FUNCTION handle_movement_update_before()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
  v_is_reconciliation_adjustment boolean;
BEGIN
  -- Check if this is a reconciliation adjustment
  IF TG_TABLE_NAME = 'expenses' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  ELSE
    v_is_reconciliation_adjustment := false;
  END IF;

  -- If this is a reconciliation adjustment, clear its balance
  IF v_is_reconciliation_adjustment THEN
    NEW.balance_after_movement := NULL;
    RETURN NEW;
  END IF;

  -- Extract account_id, date, and amount based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;
    v_amount := NEW.total_amount;
    
    -- Only process paid invoices with a payment_date
    IF NEW.invoice_status != 'paid' OR NEW.payment_date IS NULL THEN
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

  -- Find the most recent balance before this movement (excluding this record itself)
  SELECT balance_after_movement INTO v_previous_balance
  FROM (
    SELECT balance_after_movement, payment_date as movement_date, created_at, invoice_id as movement_id
    FROM invoices
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND payment_date IS NOT NULL
      AND (payment_date < v_movement_date OR (payment_date = v_movement_date AND created_at < NEW.created_at))
      AND invoice_status = 'paid'
      AND (TG_TABLE_NAME != 'invoices' OR invoice_id != NEW.invoice_id)
    UNION ALL
    SELECT balance_after_movement, expense_date as movement_date, created_at, expense_id as movement_id
    FROM expenses
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (expense_date < v_movement_date OR (expense_date = v_movement_date AND created_at < NEW.created_at))
      AND COALESCE(is_reconciliation_adjustment, false) = false
      AND (TG_TABLE_NAME != 'expenses' OR expense_id != NEW.expense_id)
    UNION ALL
    SELECT balance_after_movement, income_date as movement_date, created_at, income_id as movement_id
    FROM incomes
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
      AND COALESCE(is_reconciliation_adjustment, false) = false
      AND (TG_TABLE_NAME != 'incomes' OR income_id != NEW.income_id)
  ) movements
  ORDER BY movement_date DESC, created_at DESC
  LIMIT 1;

  -- If no previous balance found, use account's initial balance
  IF v_previous_balance IS NULL THEN
    v_previous_balance := get_account_starting_balance(v_account_id);
  END IF;

  -- Calculate new balance
  v_new_balance := v_previous_balance + v_amount;

  -- Set the balance on the updated record
  NEW.balance_after_movement := v_new_balance;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Rename existing handle_movement_update to handle_movement_update_after
DROP FUNCTION IF EXISTS handle_movement_update() CASCADE;

CREATE OR REPLACE FUNCTION handle_movement_update_after()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_old_account_id text;
  v_recalc_date date;
  v_is_reconciliation_adjustment boolean;
  v_was_reconciliation_adjustment boolean;
BEGIN
  -- Check if this is or was a reconciliation adjustment
  IF TG_TABLE_NAME = 'expenses' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
    v_was_reconciliation_adjustment := COALESCE(OLD.is_reconciliation_adjustment, false);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
    v_was_reconciliation_adjustment := COALESCE(OLD.is_reconciliation_adjustment, false);
  ELSE
    v_is_reconciliation_adjustment := false;
    v_was_reconciliation_adjustment := false;
  END IF;

  -- Skip recalculation if this is a reconciliation adjustment
  IF v_is_reconciliation_adjustment THEN
    RETURN NEW;
  END IF;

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
    v_old_account_id := OLD.bank_account_id;
    v_recalc_date := LEAST(OLD.income_date, NEW.income_date);
  END IF;

  -- If bank account changed, recalculate the old account
  IF v_old_account_id IS NOT NULL AND v_old_account_id != v_account_id THEN
    PERFORM recalculate_account_balances(v_old_account_id, v_recalc_date);
  END IF;

  -- Recalculate the current/new account (all movements after this one)
  IF v_account_id IS NOT NULL THEN
    PERFORM recalculate_account_balances(v_account_id, v_recalc_date);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop all existing UPDATE triggers
DROP TRIGGER IF EXISTS trg_invoice_balance_update ON invoices;
DROP TRIGGER IF EXISTS trg_expense_balance_update ON expenses;
DROP TRIGGER IF EXISTS trg_income_balance_update ON incomes;

-- Create BEFORE UPDATE triggers (recalculate balance on edited record)
CREATE TRIGGER trg_invoice_balance_update_before
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_before();

CREATE TRIGGER trg_expense_balance_update_before
  BEFORE UPDATE ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_before();

CREATE TRIGGER trg_income_balance_update_before
  BEFORE UPDATE ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_before();

-- Create AFTER UPDATE triggers (recalculate subsequent movements)
CREATE TRIGGER trg_invoice_balance_update_after
  AFTER UPDATE ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_after();

CREATE TRIGGER trg_expense_balance_update_after
  AFTER UPDATE ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_after();

CREATE TRIGGER trg_income_balance_update_after
  AFTER UPDATE ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL OR OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_update_after();

-- Add helpful comments
COMMENT ON FUNCTION handle_movement_update_before IS 
  'BEFORE UPDATE trigger function that recalculates and sets balance_after_movement on the edited record';

COMMENT ON FUNCTION handle_movement_update_after IS 
  'AFTER UPDATE trigger function that recalculates balances for all subsequent movements';
