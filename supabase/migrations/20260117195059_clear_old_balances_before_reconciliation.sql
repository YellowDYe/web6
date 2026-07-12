/*
  # Clear Old Balance Values Before Reconciliation

  ## Problem
  The balance calculation functions were using old `balance_after_movement` values 
  from entries created BEFORE the reconciliation_date, causing incorrect balances.
  
  ## Solution
  1. Clear all balance_after_movement values for movements before reconciliation_date
  2. Update balance calculation functions to respect reconciliation_date
  3. Recalculate all balances starting from initial_balance
  
  ## Changes
  - Sets balance_after_movement = NULL for all old movements
  - Updates recalculate_movement_balance_forward to respect reconciliation
  - Recalculates all balances from scratch
*/

-- Step 1: Clear all balance_after_movement values for movements created before reconciliation_date
UPDATE invoices i
SET balance_after_movement = NULL
FROM bank_accounts ba
WHERE i.bank_account_id = ba.account_id
  AND i.created_at <= ba.reconciliation_date;

UPDATE expenses e
SET balance_after_movement = NULL
FROM bank_accounts ba
WHERE e.bank_account_id = ba.account_id
  AND e.created_at <= ba.reconciliation_date;

UPDATE incomes inc
SET balance_after_movement = NULL
FROM bank_accounts ba
WHERE inc.bank_account_id = ba.account_id
  AND inc.created_at <= ba.reconciliation_date;

-- Step 2: Drop and recreate the balance calculation function with reconciliation awareness
DROP FUNCTION IF EXISTS recalculate_movement_balance_forward(TEXT, TIMESTAMPTZ);

CREATE OR REPLACE FUNCTION recalculate_movement_balance_forward(
  p_account_id TEXT,
  p_from_date TIMESTAMPTZ
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_balance NUMERIC(12,2);
  v_movement RECORD;
  v_reconciliation_date TIMESTAMPTZ;
BEGIN
  -- Get the reconciliation date for this account
  SELECT reconciliation_date INTO v_reconciliation_date
  FROM bank_accounts
  WHERE account_id = p_account_id;

  -- Find the starting balance
  -- If p_from_date is before or equal to reconciliation_date, start from initial_balance
  -- Otherwise, find the most recent balance_after_movement AFTER reconciliation_date
  IF p_from_date <= v_reconciliation_date THEN
    -- Start from initial balance
    SELECT initial_balance INTO v_current_balance
    FROM bank_accounts
    WHERE account_id = p_account_id;
  ELSE
    -- Find most recent balance AFTER reconciliation date but before p_from_date
    SELECT balance_after_movement INTO v_current_balance
    FROM (
      SELECT balance_after_movement, payment_date as movement_date, created_at
      FROM invoices
      WHERE bank_account_id = p_account_id
        AND invoice_status = 'paid'
        AND payment_date IS NOT NULL
        AND balance_after_movement IS NOT NULL
        AND created_at > v_reconciliation_date
        AND created_at < p_from_date
      UNION ALL
      SELECT balance_after_movement, expense_date as movement_date, created_at
      FROM expenses
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND created_at > v_reconciliation_date
        AND created_at < p_from_date
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = p_account_id
        AND balance_after_movement IS NOT NULL
        AND created_at > v_reconciliation_date
        AND created_at < p_from_date
    ) all_movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;

    -- If no balance found after reconciliation, use initial_balance
    IF v_current_balance IS NULL THEN
      SELECT initial_balance INTO v_current_balance
      FROM bank_accounts
      WHERE account_id = p_account_id;
    END IF;
  END IF;

  -- Process all movements after p_from_date in chronological order
  FOR v_movement IN (
    SELECT 'invoice' as type, id, payment_date as movement_date, created_at, total_amount as amount
    FROM invoices
    WHERE bank_account_id = p_account_id
      AND invoice_status = 'paid'
      AND payment_date IS NOT NULL
      AND created_at >= p_from_date
      AND created_at > v_reconciliation_date
    UNION ALL
    SELECT 'expense' as type, id, expense_date as movement_date, created_at, -expense_total as amount
    FROM expenses
    WHERE bank_account_id = p_account_id
      AND created_at >= p_from_date
      AND created_at > v_reconciliation_date
      AND (
        COALESCE(is_reconciliation_adjustment, false) = false
        OR created_at = v_reconciliation_date
      )
    UNION ALL
    SELECT 'income' as type, id, income_date as movement_date, created_at, income_amount as amount
    FROM incomes
    WHERE bank_account_id = p_account_id
      AND created_at >= p_from_date
      AND created_at > v_reconciliation_date
      AND (
        COALESCE(is_reconciliation_adjustment, false) = false
        OR created_at = v_reconciliation_date
      )
    ORDER BY movement_date, created_at
  ) LOOP
    -- Calculate new balance
    v_current_balance := v_current_balance + v_movement.amount;

    -- Update the balance
    CASE v_movement.type
      WHEN 'invoice' THEN
        UPDATE invoices
        SET balance_after_movement = v_current_balance
        WHERE id = v_movement.id;
      WHEN 'expense' THEN
        UPDATE expenses
        SET balance_after_movement = v_current_balance
        WHERE id = v_movement.id;
      WHEN 'income' THEN
        UPDATE incomes
        SET balance_after_movement = v_current_balance
        WHERE id = v_movement.id;
    END CASE;
  END LOOP;
END;
$$;

-- Step 3: Drop and recreate the repair function with reconciliation awareness
DROP FUNCTION IF EXISTS repair_all_account_balances();

CREATE OR REPLACE FUNCTION repair_all_account_balances()
RETURNS TABLE(account_id TEXT, movements_updated INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_account RECORD;
  v_count INTEGER;
  v_reconciliation_date TIMESTAMPTZ;
BEGIN
  FOR v_account IN SELECT ba.account_id FROM bank_accounts ba LOOP
    -- Get reconciliation date
    SELECT ba.reconciliation_date INTO v_reconciliation_date
    FROM bank_accounts ba
    WHERE ba.account_id = v_account.account_id;

    -- Clear all balances for movements after reconciliation
    UPDATE invoices
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date;

    UPDATE expenses
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date;

    UPDATE incomes
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date;

    -- Recalculate from first movement after reconciliation
    PERFORM recalculate_movement_balance_forward(
      v_account.account_id,
      v_reconciliation_date
    );

    -- Count updated movements
    SELECT 
      COALESCE(
        (SELECT COUNT(*) FROM invoices WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date), 0
      ) +
      COALESCE(
        (SELECT COUNT(*) FROM expenses WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date), 0
      ) +
      COALESCE(
        (SELECT COUNT(*) FROM incomes WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date), 0
      )
    INTO v_count;

    RETURN QUERY SELECT v_account.account_id, v_count;
  END LOOP;
END;
$$;

-- Step 4: Run the repair function to fix all balances
SELECT * FROM repair_all_account_balances();
