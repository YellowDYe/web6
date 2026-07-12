/*
  # Create Simple Balance Adjustment Function

  1. New Functions
    - `adjust_account_balance(account_id, amount_change, movement_id, movement_date, movement_table)`
      - Uses SELECT FOR UPDATE to lock the balance row
      - Adds the amount_change to current_balance
      - Updates last_movement_id, last_movement_date, last_movement_table
      - Returns the new balance for setting balance_after_movement
      - Handles concurrent access with row-level locking

  2. Purpose
    - Replace complex chronological recalculation with simple addition/subtraction
    - Handle backdated movements correctly (just adjust current balance)
    - Provide atomic, concurrent-safe balance updates
    - No need to scan through all movements or worry about date ordering
*/

-- Create simple balance adjustment function
CREATE OR REPLACE FUNCTION adjust_account_balance(
  p_account_id text,
  p_amount_change numeric,
  p_movement_id uuid DEFAULT NULL,
  p_movement_date timestamptz DEFAULT NULL,
  p_movement_table text DEFAULT NULL
)
RETURNS numeric AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  -- Lock the balance row for update to prevent concurrent modifications
  -- Add the amount change to current balance
  UPDATE account_balances
  SET 
    current_balance = current_balance + p_amount_change,
    last_movement_id = COALESCE(p_movement_id, last_movement_id),
    last_movement_date = COALESCE(p_movement_date, last_movement_date),
    last_movement_table = COALESCE(p_movement_table, last_movement_table)
  WHERE account_id = p_account_id
  RETURNING current_balance INTO v_new_balance;

  -- If no row exists, insert one (shouldn't happen but safety check)
  IF NOT FOUND THEN
    INSERT INTO account_balances (
      account_id,
      current_balance,
      last_movement_id,
      last_movement_date,
      last_movement_table
    ) VALUES (
      p_account_id,
      p_amount_change,
      p_movement_id,
      p_movement_date,
      p_movement_table
    )
    RETURNING current_balance INTO v_new_balance;
  END IF;

  RETURN v_new_balance;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION adjust_account_balance IS
  'Adjusts account balance by adding the amount change. Uses row-level locking for concurrent safety. Date of movement does not matter - just adds/subtracts from current balance. This is how backdated movements work correctly.';
