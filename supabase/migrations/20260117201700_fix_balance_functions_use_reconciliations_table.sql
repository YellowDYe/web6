/*
  # Fix Balance Calculation Functions to Use bank_account_reconciliations Table
  
  1. Problem
    - Balance calculations use bank_accounts.initial_balance and reconciliation_date
    - The real reconciliation data is in bank_account_reconciliations table
    - Each reconciliation creates a new baseline with new_balance
    
  2. Solution
    - Drop old function versions
    - Update get_account_starting_balance to get latest reconciliation from bank_account_reconciliations
    - Update all calculation functions to use the latest reconciliation as starting point
    - Only process movements created after the latest reconciliation_date
    
  3. Process
    - Find the most recent reconciliation record
    - Use its new_balance as the starting balance
    - Use its reconciliation_date as the cutoff
    - Process all movements created after that date
    
  4. Security
    - No RLS changes
*/

-- Drop the old versions of the function
DROP FUNCTION IF EXISTS recalculate_account_balances(text, date, timestamptz);
DROP FUNCTION IF EXISTS recalculate_account_balances(text, timestamptz, timestamptz);

-- Updated function to get starting balance from latest reconciliation
CREATE OR REPLACE FUNCTION get_account_starting_balance(p_account_id text)
RETURNS numeric(15,2) AS $$
DECLARE
  v_reconciliation_balance numeric(15,2);
  v_initial_balance numeric(15,2);
BEGIN
  -- Get the most recent reconciliation balance
  SELECT new_balance INTO v_reconciliation_balance
  FROM bank_account_reconciliations
  WHERE bank_account_id = p_account_id
  ORDER BY reconciliation_date DESC, created_at DESC
  LIMIT 1;
  
  -- If we have a reconciliation, use it; otherwise fall back to bank_accounts.initial_balance
  IF v_reconciliation_balance IS NOT NULL THEN
    RETURN v_reconciliation_balance;
  END IF;
  
  -- Fallback to bank_accounts table
  SELECT initial_balance INTO v_initial_balance
  FROM bank_accounts
  WHERE account_id = p_account_id;
  
  RETURN COALESCE(v_initial_balance, 0);
END;
$$ LANGUAGE plpgsql;

-- Main function to recalculate balances using reconciliations
CREATE OR REPLACE FUNCTION recalculate_account_balances(
  p_account_id text,
  p_from_date date DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_running_balance numeric(15,2);
  v_movement record;
  v_previous_balance numeric(15,2);
  v_reconciliation_date timestamptz;
BEGIN
  -- Get the most recent reconciliation date and balance
  SELECT reconciliation_date, new_balance 
  INTO v_reconciliation_date, v_running_balance
  FROM bank_account_reconciliations
  WHERE bank_account_id = p_account_id
  ORDER BY reconciliation_date DESC, created_at DESC
  LIMIT 1;
  
  -- If no reconciliation found, use bank_accounts
  IF v_reconciliation_date IS NULL THEN
    SELECT reconciliation_date, initial_balance
    INTO v_reconciliation_date, v_running_balance
    FROM bank_accounts
    WHERE account_id = p_account_id;
  END IF;
  
  -- Default to beginning of time if still null
  IF v_reconciliation_date IS NULL THEN
    v_reconciliation_date := '-infinity'::timestamptz;
  END IF;
  
  IF v_running_balance IS NULL THEN
    v_running_balance := 0;
  END IF;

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

    v_running_balance := COALESCE(v_previous_balance, v_running_balance);
  END IF;

  -- Process all movements chronologically that have a balance_after_movement
  -- EXCLUDING reconciliation adjustments and movements before reconciliation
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

-- Trigger function for INSERT operations - updated to use reconciliations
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

  -- Get the most recent reconciliation date
  SELECT reconciliation_date INTO v_reconciliation_date
  FROM bank_account_reconciliations
  WHERE bank_account_id = v_account_id
  ORDER BY reconciliation_date DESC, created_at DESC
  LIMIT 1;
  
  -- If no reconciliation, use bank_accounts
  IF v_reconciliation_date IS NULL THEN
    SELECT reconciliation_date INTO v_reconciliation_date
    FROM bank_accounts
    WHERE account_id = v_account_id;
  END IF;
  
  -- Default to beginning of time
  IF v_reconciliation_date IS NULL THEN
    v_reconciliation_date := '-infinity'::timestamptz;
  END IF;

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

  -- If no previous balance found, use reconciliation or account's initial balance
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

COMMENT ON FUNCTION get_account_starting_balance IS 
  'Returns the new_balance from the latest reconciliation in bank_account_reconciliations, or initial_balance from bank_accounts as fallback';

COMMENT ON FUNCTION recalculate_account_balances IS 
  'Recalculates balance_after_movement for all movements in an account from the latest reconciliation forward';

COMMENT ON FUNCTION handle_movement_insert IS 
  'Trigger function that calculates balance for newly inserted movements using reconciliations';
