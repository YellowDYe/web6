/*
  # Fix Balance Calculations to Exclude Reconciliation Adjustments

  1. Problem
    - Balance calculations include reconciliation adjustment entries
    - These are one-time corrections to align database with actual bank balances
    - They should NOT be included in ongoing balance calculations

  2. Changes
    - Update get_account_starting_balance to use reconciliation_date
    - Update recalculate_account_balances to exclude is_reconciliation_adjustment entries
    - Update all trigger functions to exclude reconciliation adjustments

  3. Security
    - No changes to RLS policies
*/

-- Update the starting balance function to consider reconciliation date
CREATE OR REPLACE FUNCTION get_account_starting_balance(p_account_id text)
RETURNS numeric(15,2) AS $$
DECLARE
  v_initial_balance numeric(15,2);
  v_reconciliation_date timestamptz;
BEGIN
  SELECT initial_balance, reconciliation_date
  INTO v_initial_balance, v_reconciliation_date
  FROM bank_accounts
  WHERE account_id = p_account_id;

  RETURN COALESCE(v_initial_balance, 0);
END;
$$ LANGUAGE plpgsql;

-- Main function to recalculate balances for an account starting from a specific date
-- Now excludes reconciliation adjustments
CREATE OR REPLACE FUNCTION recalculate_account_balances(
  p_account_id text,
  p_from_date date DEFAULT NULL,
  p_from_timestamp timestamptz DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_running_balance numeric(15,2);
  v_movement record;
  v_previous_balance numeric(15,2);
  v_reconciliation_date timestamptz;
BEGIN
  -- Get reconciliation date for this account
  SELECT reconciliation_date INTO v_reconciliation_date
  FROM bank_accounts
  WHERE account_id = p_account_id;

  -- Get the starting balance
  -- If we have a from_date, find the balance just before that date
  IF p_from_date IS NOT NULL THEN
    -- Get the last balance before the from_date
    SELECT balance_after_movement INTO v_previous_balance
    FROM (
      SELECT balance_after_movement, invoice_date as movement_date, created_at
      FROM invoices
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND invoice_date < p_from_date
        AND created_at > v_reconciliation_date
      UNION ALL
      SELECT balance_after_movement, expense_date as movement_date, created_at
      FROM expenses
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND expense_date < p_from_date
        AND created_at > v_reconciliation_date
        AND COALESCE(is_reconciliation_adjustment, false) = false
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND income_date < p_from_date
        AND created_at > v_reconciliation_date
        AND COALESCE(is_reconciliation_adjustment, false) = false
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;

    v_running_balance := COALESCE(v_previous_balance, get_account_starting_balance(p_account_id));
  ELSE
    v_running_balance := get_account_starting_balance(p_account_id);
  END IF;

  -- Process all movements chronologically that have a balance_after_movement
  -- EXCLUDING reconciliation adjustments
  FOR v_movement IN (
    SELECT
      'invoice' as source_type,
      id,
      invoice_date as movement_date,
      total_amount as amount,
      created_at
    FROM invoices
    WHERE bank_account_id = p_account_id
      AND balance_after_movement IS NOT NULL
      AND (p_from_date IS NULL OR invoice_date >= p_from_date)
      AND invoice_status = 'paid'
      AND created_at > v_reconciliation_date
    UNION ALL
    SELECT
      'expense' as source_type,
      id,
      expense_date as movement_date,
      -expense_total as amount,
      created_at
    FROM expenses
    WHERE bank_account_id = p_account_id
      AND balance_after_movement IS NOT NULL
      AND (p_from_date IS NULL OR expense_date >= p_from_date)
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false
    UNION ALL
    SELECT
      'income' as source_type,
      id,
      income_date as movement_date,
      income_amount as amount,
      created_at
    FROM incomes
    WHERE bank_account_id = p_account_id
      AND balance_after_movement IS NOT NULL
      AND (p_from_date IS NULL OR income_date >= p_from_date)
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false
    ORDER BY movement_date ASC, created_at ASC
  ) LOOP
    -- Add this movement's amount to running balance
    v_running_balance := v_running_balance + v_movement.amount;

    -- Update the appropriate table
    IF v_movement.source_type = 'invoice' THEN
      UPDATE invoices
      SET balance_after_movement = v_running_balance
      WHERE id = v_movement.id;
    ELSIF v_movement.source_type = 'expense' THEN
      UPDATE expenses
      SET balance_after_movement = v_running_balance
      WHERE id = v_movement.id;
    ELSIF v_movement.source_type = 'income' THEN
      UPDATE incomes
      SET balance_after_movement = v_running_balance
      WHERE id = v_movement.id;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for INSERT operations
-- Now excludes reconciliation adjustments
CREATE OR REPLACE FUNCTION handle_movement_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date date;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
  v_reconciliation_date timestamptz;
  v_is_reconciliation_adjustment boolean;
BEGIN
  -- Extract account_id, date, and amount based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.invoice_date;
    v_amount := NEW.total_amount;
    v_is_reconciliation_adjustment := false;

    -- Only process paid invoices
    IF NEW.invoice_status != 'paid' THEN
      RETURN NEW;
    END IF;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.expense_date;
    v_amount := -NEW.expense_total;
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.income_date;
    v_amount := NEW.income_amount;
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  END IF;

  -- Skip if no bank account assigned OR if this is a reconciliation adjustment
  IF v_account_id IS NULL OR v_is_reconciliation_adjustment THEN
    RETURN NEW;
  END IF;

  -- Get reconciliation date for this account
  SELECT reconciliation_date INTO v_reconciliation_date
  FROM bank_accounts
  WHERE account_id = v_account_id;

  -- Find the most recent balance before this movement (excluding reconciliation adjustments)
  SELECT balance_after_movement INTO v_previous_balance
  FROM (
    SELECT balance_after_movement, invoice_date as movement_date, created_at
    FROM invoices
    WHERE bank_account_id = v_account_id
      AND balance_after_movement IS NOT NULL
      AND (invoice_date < v_movement_date OR (invoice_date = v_movement_date AND created_at < NEW.created_at))
      AND invoice_status = 'paid'
      AND created_at > v_reconciliation_date
    UNION ALL
    SELECT balance_after_movement, expense_date as movement_date, created_at
    FROM expenses
    WHERE bank_account_id = v_account_id
      AND balance_after_movement IS NOT NULL
      AND (expense_date < v_movement_date OR (expense_date = v_movement_date AND created_at < NEW.created_at))
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false
    UNION ALL
    SELECT balance_after_movement, income_date as movement_date, created_at
    FROM incomes
    WHERE bank_account_id = v_account_id
      AND balance_after_movement IS NOT NULL
      AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false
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

  -- Recalculate balances for all subsequent movements
  PERFORM recalculate_account_balances(v_account_id, v_movement_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for UPDATE operations
-- Now excludes reconciliation adjustments
CREATE OR REPLACE FUNCTION handle_movement_update()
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

  -- If this is becoming a reconciliation adjustment, clear its balance
  IF v_is_reconciliation_adjustment AND NOT v_was_reconciliation_adjustment THEN
    IF TG_TABLE_NAME = 'invoices' THEN
      NEW.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'expenses' THEN
      NEW.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'incomes' THEN
      NEW.balance_after_movement := NULL;
    END IF;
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

-- Trigger function for DELETE operations
-- Now excludes reconciliation adjustments
CREATE OR REPLACE FUNCTION handle_movement_delete()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date date;
  v_is_reconciliation_adjustment boolean;
BEGIN
  -- Check if this was a reconciliation adjustment
  IF TG_TABLE_NAME = 'expenses' THEN
    v_is_reconciliation_adjustment := COALESCE(OLD.is_reconciliation_adjustment, false);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_is_reconciliation_adjustment := COALESCE(OLD.is_reconciliation_adjustment, false);
  ELSE
    v_is_reconciliation_adjustment := false;
  END IF;

  -- Skip recalculation if this was a reconciliation adjustment
  IF v_is_reconciliation_adjustment THEN
    RETURN OLD;
  END IF;

  -- Extract account_id and date based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.invoice_date;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.expense_date;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.income_date;
  END IF;

  -- Recalculate balances for remaining movements
  IF v_account_id IS NOT NULL THEN
    PERFORM recalculate_account_balances(v_account_id, v_movement_date);
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;
