/*
  # Populate Initial Balances for Most Recent Movements
  
  1. Purpose
    - Find the most recent movement (by date, then created_at) for each bank account
    - Calculate the current account balance using existing logic
    - Set balance_after_movement on that most recent movement
  
  2. Process
    - For each bank account:
      a. Get account's initial_balance and reconciliation_date
      b. Calculate sum of all movements after reconciliation
      c. Find the most recent movement by date (and created_at if tied)
      d. Set balance_after_movement = initial_balance + sum of movements
  
  3. Notes
    - Only sets balance on the single most recent movement per account
    - Historical movements remain NULL (won't be retroactively calculated)
    - Uses the same balance calculation logic as the service layer
*/

-- Function to populate initial balance for the most recent movement of each account
CREATE OR REPLACE FUNCTION populate_initial_movement_balances()
RETURNS TABLE(
  account_id text,
  movements_found integer,
  balance_set numeric(15,2),
  status text
) AS $$
DECLARE
  v_account record;
  v_current_balance numeric(15,2);
  v_most_recent record;
  v_movements_count integer := 0;
BEGIN
  -- Loop through each bank account
  FOR v_account IN SELECT * FROM bank_accounts LOOP
    -- Calculate current balance using reconciliation logic
    WITH all_movements AS (
      -- Paid invoices
      SELECT 
        id,
        'invoice' as source_type,
        invoice_date as movement_date,
        total_amount as amount,
        created_at
      FROM invoices
      WHERE bank_account_id = v_account.account_id
        AND invoice_status = 'paid'
        AND created_at > v_account.reconciliation_date
      UNION ALL
      -- Expenses
      SELECT 
        id,
        'expense' as source_type,
        expense_date as movement_date,
        -expense_total as amount,
        created_at
      FROM expenses
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
      UNION ALL
      -- Incomes
      SELECT 
        id,
        'income' as source_type,
        income_date as movement_date,
        income_amount as amount,
        created_at
      FROM incomes
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
    ),
    balance_calc AS (
      SELECT COALESCE(SUM(amount), 0) as total_movement
      FROM all_movements
    )
    SELECT v_account.initial_balance + total_movement INTO v_current_balance
    FROM balance_calc;

    -- Find the most recent movement (by date, then created_at)
    SELECT * INTO v_most_recent
    FROM (
      SELECT 
        id,
        'invoice' as source_type,
        invoice_date as movement_date,
        created_at
      FROM invoices
      WHERE bank_account_id = v_account.account_id
        AND invoice_status = 'paid'
      UNION ALL
      SELECT 
        id,
        'expense' as source_type,
        expense_date as movement_date,
        created_at
      FROM expenses
      WHERE bank_account_id = v_account.account_id
      UNION ALL
      SELECT 
        id,
        'income' as source_type,
        income_date as movement_date,
        created_at
      FROM incomes
      WHERE bank_account_id = v_account.account_id
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;

    -- If we found a most recent movement, set its balance
    IF v_most_recent.id IS NOT NULL THEN
      IF v_most_recent.source_type = 'invoice' THEN
        UPDATE invoices 
        SET balance_after_movement = v_current_balance
        WHERE id = v_most_recent.id;
      ELSIF v_most_recent.source_type = 'expense' THEN
        UPDATE expenses 
        SET balance_after_movement = v_current_balance
        WHERE id = v_most_recent.id;
      ELSIF v_most_recent.source_type = 'income' THEN
        UPDATE incomes 
        SET balance_after_movement = v_current_balance
        WHERE id = v_most_recent.id;
      END IF;

      v_movements_count := v_movements_count + 1;
      
      -- Return status for this account
      account_id := v_account.account_id;
      movements_found := 1;
      balance_set := v_current_balance;
      status := 'success';
      RETURN NEXT;
    ELSE
      -- No movements found for this account
      account_id := v_account.account_id;
      movements_found := 0;
      balance_set := NULL;
      status := 'no_movements';
      RETURN NEXT;
    END IF;
  END LOOP;

  RETURN;
END;
$$ LANGUAGE plpgsql;

-- Execute the function to populate initial balances
SELECT * FROM populate_initial_movement_balances();

-- Add helpful comment
COMMENT ON FUNCTION populate_initial_movement_balances IS 
  'One-time function to populate balance_after_movement for the most recent movement of each bank account';
