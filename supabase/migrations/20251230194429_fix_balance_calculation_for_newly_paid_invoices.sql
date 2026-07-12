/*
  # Fix Balance Calculation for Newly-Paid Invoices

  1. Problem Identified
    - When an invoice transitions from 'draft' to 'paid', payment_date is set correctly
    - However, recalculate_account_balances() filters for balance_after_movement IS NOT NULL
    - This excludes newly-paid invoices from balance calculations
    - Result: Invoice never gets balance_after_movement set, bank account never updated

  2. Root Cause
    - In recalculate_account_balances(), the main processing loop has WHERE clause:
      "AND balance_after_movement IS NOT NULL"
    - This was intended to only update movements that already have balances
    - But it prevents NEW paid invoices from ever getting their first balance

  3. Solution
    - Remove balance_after_movement IS NOT NULL from main processing loop
    - Keep it only for finding previous balances (which makes sense)
    - Allow ALL paid invoices with payment_date to be processed
    - Also fix handle_movement_insert_after() to use payment_date

  4. Changes
    - Update recalculate_account_balances() function
    - Update handle_movement_insert_after() function
    - Both functions now consistently use payment_date for invoices
*/

-- Fix recalculate_account_balances to include invoices without existing balances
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
BEGIN
  -- Get the starting balance
  -- If we have a from_date, find the balance just before that date
  IF p_from_date IS NOT NULL THEN
    -- Get the last balance before the from_date using payment_date for invoices
    -- KEEP the balance_after_movement IS NOT NULL here - we're looking for existing balances
    SELECT balance_after_movement INTO v_previous_balance
    FROM (
      SELECT balance_after_movement, payment_date as movement_date, created_at
      FROM invoices
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND payment_date IS NOT NULL
        AND payment_date < p_from_date
        AND invoice_status = 'paid'
      UNION ALL
      SELECT balance_after_movement, expense_date as movement_date, created_at
      FROM expenses
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND expense_date < p_from_date
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND income_date < p_from_date
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;

    v_running_balance := COALESCE(v_previous_balance, get_account_starting_balance(p_account_id));
  ELSE
    v_running_balance := get_account_starting_balance(p_account_id);
  END IF;

  -- Process all movements chronologically
  -- REMOVED balance_after_movement IS NOT NULL - this allows newly-paid invoices to be included!
  FOR v_movement IN (
    SELECT
      'invoice' as source_type,
      id,
      payment_date as movement_date,
      total_amount as amount,
      created_at
    FROM invoices
    WHERE bank_account_id = p_account_id
      AND payment_date IS NOT NULL
      AND (p_from_date IS NULL OR payment_date >= p_from_date)
      AND invoice_status = 'paid'
    UNION ALL
    SELECT
      'expense' as source_type,
      id,
      expense_date as movement_date,
      -expense_total as amount,
      created_at
    FROM expenses
    WHERE bank_account_id = p_account_id
      AND (p_from_date IS NULL OR expense_date >= p_from_date)
    UNION ALL
    SELECT
      'income' as source_type,
      id,
      income_date as movement_date,
      income_amount as amount,
      created_at
    FROM incomes
    WHERE bank_account_id = p_account_id
      AND (p_from_date IS NULL OR income_date >= p_from_date)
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

-- Fix handle_movement_insert_after to use payment_date consistently
CREATE OR REPLACE FUNCTION handle_movement_insert_after()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date date;
BEGIN
  -- Extract account_id and date based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;  -- Changed from invoice_date to payment_date

    -- Only process if paid and has a payment_date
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
  PERFORM recalculate_account_balances(v_account_id, v_movement_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update comments
COMMENT ON FUNCTION recalculate_account_balances IS
  'Recalculates balance_after_movement for all movements in an account from a given date forward. Uses payment_date for invoices. NOW INCLUDES newly-paid invoices without existing balances.';

COMMENT ON FUNCTION handle_movement_insert_after IS
  'AFTER INSERT trigger: Recalculates balances for subsequent movements after the new movement is committed. Uses payment_date for invoices.';
