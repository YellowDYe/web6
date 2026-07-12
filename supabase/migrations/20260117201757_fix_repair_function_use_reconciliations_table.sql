/*
  # Fix repair_all_account_balances to Use bank_account_reconciliations Table
  
  1. Problem
    - repair_all_account_balances uses bank_accounts.reconciliation_date
    - Should use latest reconciliation from bank_account_reconciliations table
    
  2. Solution
    - Update repair_all_account_balances to query bank_account_reconciliations
    - Use the latest reconciliation_date and new_balance as starting point
    - Process all movements created after that reconciliation
    
  3. Security
    - No RLS changes
*/

-- Drop and recreate repair function to use bank_account_reconciliations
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
  v_starting_balance NUMERIC(15,2);
  v_running_balance NUMERIC(15,2);
  v_movement RECORD;
BEGIN
  FOR v_account IN SELECT ba.account_id FROM bank_accounts ba LOOP
    -- Get the most recent reconciliation
    SELECT reconciliation_date, new_balance
    INTO v_reconciliation_date, v_starting_balance
    FROM bank_account_reconciliations
    WHERE bank_account_id = v_account.account_id
    ORDER BY reconciliation_date DESC, created_at DESC
    LIMIT 1;
    
    -- If no reconciliation found, use bank_accounts
    IF v_reconciliation_date IS NULL THEN
      SELECT ba.reconciliation_date, ba.initial_balance
      INTO v_reconciliation_date, v_starting_balance
      FROM bank_accounts ba
      WHERE ba.account_id = v_account.account_id;
    END IF;
    
    -- Default to beginning of time if still null
    IF v_reconciliation_date IS NULL THEN
      v_reconciliation_date := '-infinity'::timestamptz;
    END IF;
    
    IF v_starting_balance IS NULL THEN
      v_starting_balance := 0;
    END IF;

    -- Clear all balances for movements after reconciliation
    UPDATE invoices
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date;

    UPDATE expenses
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false;

    UPDATE incomes
    SET balance_after_movement = NULL
    WHERE bank_account_id = v_account.account_id
      AND created_at > v_reconciliation_date
      AND COALESCE(is_reconciliation_adjustment, false) = false;

    -- Start with the reconciliation balance
    v_running_balance := v_starting_balance;

    -- Process all movements chronologically after reconciliation
    FOR v_movement IN (
      SELECT 
        'invoice' as source_type,
        id,
        invoice_date as movement_date,
        total_amount as amount,
        created_at
      FROM invoices
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_reconciliation_date
        AND invoice_status = 'paid'
      UNION ALL
      SELECT 
        'expense' as source_type,
        id,
        expense_date as movement_date,
        -expense_total as amount,
        created_at
      FROM expenses
      WHERE bank_account_id = v_account.account_id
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
      WHERE bank_account_id = v_account.account_id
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

    -- Count updated movements
    SELECT 
      COALESCE(
        (SELECT COUNT(*) FROM invoices WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date), 0
      ) +
      COALESCE(
        (SELECT COUNT(*) FROM expenses WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date AND COALESCE(is_reconciliation_adjustment, false) = false), 0
      ) +
      COALESCE(
        (SELECT COUNT(*) FROM incomes WHERE bank_account_id = v_account.account_id AND balance_after_movement IS NOT NULL AND created_at > v_reconciliation_date), 0
      )
    INTO v_count;

    RETURN QUERY SELECT v_account.account_id, v_count;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION repair_all_account_balances IS 
  'Repairs all balances for all accounts using bank_account_reconciliations table as the starting point';

-- Run the updated repair function
SELECT * FROM repair_all_account_balances();
