/*
  # Create Balance Repair Function

  1. New Functions
    - `repair_account_balance(account_id)` - Repairs balance for a single account
    - `repair_all_account_balances()` - Repairs balances for all accounts

  2. How It Works
    - Finds the most recent reconciliation for the account
    - Resets account balance to the reconciliation value
    - Replays all movements since reconciliation chronologically
    - Updates balance_after_movement for each movement
    - Returns summary of movements processed

  3. Purpose
    - Fix any balance inconsistencies
    - Establish correct starting point after migration
    - Can be run anytime to verify balance correctness
*/

-- Repair balance for a single account
CREATE OR REPLACE FUNCTION repair_account_balance(p_account_id text)
RETURNS TABLE (
  account_id text,
  starting_balance numeric,
  movements_processed integer,
  final_balance numeric
) AS $$
DECLARE
  v_starting_balance numeric;
  v_reconciliation_date timestamptz;
  v_current_balance numeric;
  v_movements_count integer := 0;
  v_movement RECORD;
BEGIN
  -- Find most recent reconciliation
  SELECT 
    new_balance,
    reconciliation_date
  INTO 
    v_starting_balance,
    v_reconciliation_date
  FROM bank_account_reconciliations
  WHERE bank_account_id = p_account_id
  ORDER BY reconciliation_date DESC, created_at DESC
  LIMIT 1;
  
  -- If no reconciliation, use initial balance
  IF v_starting_balance IS NULL THEN
    SELECT initial_balance
    INTO v_starting_balance
    FROM bank_accounts
    WHERE bank_accounts.account_id = p_account_id;
    
    v_reconciliation_date := '2025-01-01 00:00:00-06'::timestamptz;
  END IF;
  
  -- Reset account balance to starting point
  UPDATE account_balances
  SET 
    current_balance = v_starting_balance,
    last_movement_date = v_reconciliation_date,
    last_movement_id = NULL,
    last_movement_table = NULL
  WHERE account_balances.account_id = p_account_id;
  
  -- If no row exists, insert it
  IF NOT FOUND THEN
    INSERT INTO account_balances (account_id, current_balance, last_movement_date)
    VALUES (p_account_id, v_starting_balance, v_reconciliation_date);
  END IF;
  
  v_current_balance := v_starting_balance;
  
  -- Process all paid invoices since reconciliation
  FOR v_movement IN
    SELECT 
      invoice_id as id,
      payment_date as movement_date,
      total_amount as amount,
      created_at
    FROM invoices
    WHERE bank_account_id = p_account_id
      AND invoice_status = 'paid'
      AND payment_date IS NOT NULL
      AND payment_date >= v_reconciliation_date
    ORDER BY payment_date, created_at
  LOOP
    v_current_balance := v_current_balance + v_movement.amount;
    v_movements_count := v_movements_count + 1;
    
    UPDATE invoices
    SET balance_after_movement = v_current_balance
    WHERE invoice_id = v_movement.id;
  END LOOP;
  
  -- Process all expenses since reconciliation
  FOR v_movement IN
    SELECT 
      expense_id as id,
      expense_date as movement_date,
      expense_total as amount,
      created_at
    FROM expenses
    WHERE bank_account_id = p_account_id
      AND expense_date >= v_reconciliation_date
    ORDER BY expense_date, created_at
  LOOP
    v_current_balance := v_current_balance - v_movement.amount;
    v_movements_count := v_movements_count + 1;
    
    UPDATE expenses
    SET balance_after_movement = v_current_balance
    WHERE expense_id = v_movement.id;
  END LOOP;
  
  -- Process all incomes since reconciliation
  FOR v_movement IN
    SELECT 
      income_id as id,
      income_date as movement_date,
      income_amount as amount,
      created_at
    FROM incomes
    WHERE bank_account_id = p_account_id
      AND income_date >= v_reconciliation_date
    ORDER BY income_date, created_at
  LOOP
    v_current_balance := v_current_balance + v_movement.amount;
    v_movements_count := v_movements_count + 1;
    
    UPDATE incomes
    SET balance_after_movement = v_current_balance
    WHERE income_id = v_movement.id;
  END LOOP;
  
  -- Update final balance in account_balances
  UPDATE account_balances
  SET current_balance = v_current_balance
  WHERE account_balances.account_id = p_account_id;
  
  -- Return summary
  RETURN QUERY SELECT 
    p_account_id,
    v_starting_balance,
    v_movements_count,
    v_current_balance;
END;
$$ LANGUAGE plpgsql;

-- Repair all account balances
CREATE OR REPLACE FUNCTION repair_all_account_balances()
RETURNS TABLE (
  account_id text,
  starting_balance numeric,
  movements_processed integer,
  final_balance numeric
) AS $$
DECLARE
  v_account RECORD;
BEGIN
  FOR v_account IN SELECT bank_accounts.account_id FROM bank_accounts
  LOOP
    RETURN QUERY SELECT * FROM repair_account_balance(v_account.account_id);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION repair_account_balance IS
  'Repairs the balance for a single account by replaying all movements since the last reconciliation. Use this to fix any balance inconsistencies or after migration.';

COMMENT ON FUNCTION repair_all_account_balances IS
  'Repairs balances for all accounts. Returns a summary of movements processed for each account.';
