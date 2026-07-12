/*
  # Fix Reconciliation Function for History-Based Balance Table
  
  1. Problem
    - The reconciliation function tries to UPDATE a `current_balance` column
    - This column doesn't exist in the new history-based account_balances table
    - Each balance change must INSERT a new row, not UPDATE
  
  2. Solution
    - Replace reconcile_account_balance function
    - Insert new history row instead of updating
    - Align with the same pattern used by invoice/expense/income triggers
    - Use movement_date parameter for the reconciliation timestamp
  
  3. New Approach
    - Get current balance from history
    - Insert reconciliation record into bank_account_reconciliations
    - Insert new balance history row with the reconciled amount
    - Return reconciliation ID
*/

-- Drop and recreate the reconciliation function
CREATE OR REPLACE FUNCTION reconcile_account_balance(
  p_account_id text,
  p_old_balance numeric,
  p_new_balance numeric,
  p_reconciliation_date timestamptz
)
RETURNS uuid AS $$
DECLARE
  v_reconciliation_id uuid;
  v_current_balance numeric;
  v_balance_change numeric;
BEGIN
  -- Get the actual current balance from history
  v_current_balance := COALESCE(get_current_balance(p_account_id), 0);
  
  -- Calculate the balance change
  v_balance_change := p_new_balance - v_current_balance;
  
  -- Create reconciliation record
  INSERT INTO bank_account_reconciliations (
    bank_account_id,
    previous_balance,
    new_balance,
    reconciliation_date
  )
  VALUES (
    p_account_id,
    v_current_balance,
    p_new_balance,
    p_reconciliation_date
  )
  RETURNING id INTO v_reconciliation_id;
  
  -- Insert new balance history row (like other movement triggers do)
  INSERT INTO account_balances (
    account_id,
    previous_balance,
    new_balance,
    balance_change,
    movement_id,
    movement_table,
    movement_date,
    change_reason
  ) VALUES (
    p_account_id,
    v_current_balance,
    p_new_balance,
    v_balance_change,
    v_reconciliation_id::text,
    'bank_account_reconciliations',
    p_reconciliation_date,
    'reconciliation'
  );
  
  RETURN v_reconciliation_id;
END;
$$ LANGUAGE plpgsql;
