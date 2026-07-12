/*
  # Fix Reconciliation Function Column Name
  
  1. Changes
    - Update reconcile_account_balance function to use correct column name
    - Change `old_balance` to `previous_balance` to match table structure
  
  2. Why
    - The bank_account_reconciliations table uses column name `previous_balance`
    - The function was trying to insert into non-existent column `old_balance`
    - This was causing reconciliation operations to fail
*/

-- Drop and recreate the function with correct column name
CREATE OR REPLACE FUNCTION reconcile_account_balance(
  p_account_id text,
  p_old_balance numeric,
  p_new_balance numeric,
  p_reconciliation_date timestamptz
)
RETURNS uuid AS $$
DECLARE
  v_reconciliation_id uuid;
BEGIN
  -- Create reconciliation record with correct column name
  INSERT INTO bank_account_reconciliations (
    bank_account_id,
    previous_balance,
    new_balance,
    reconciliation_date
  )
  VALUES (
    p_account_id,
    p_old_balance,
    p_new_balance,
    p_reconciliation_date
  )
  RETURNING id INTO v_reconciliation_id;
  
  -- Directly set the account balance
  UPDATE account_balances
  SET 
    current_balance = p_new_balance,
    last_movement_date = p_reconciliation_date,
    last_movement_id = v_reconciliation_id,
    last_movement_table = 'bank_account_reconciliations'
  WHERE account_id = p_account_id;
  
  -- Create entry if account doesn't exist in account_balances
  INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
  VALUES (p_account_id, p_new_balance, p_reconciliation_date, v_reconciliation_id, 'bank_account_reconciliations')
  ON CONFLICT (account_id) DO NOTHING;
  
  RETURN v_reconciliation_id;
END;
$$ LANGUAGE plpgsql;
