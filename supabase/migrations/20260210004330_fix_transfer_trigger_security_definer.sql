/*
  # Fix Transfer Trigger to Use SECURITY DEFINER

  1. Problem
    - Transfer trigger function runs without SECURITY DEFINER
    - This means it uses the calling user's permissions
    - Can fail with RLS violations

  2. Solution
    - Recreate trigger function with SECURITY DEFINER
    - This bypasses RLS and ensures trigger always works
    - Matches the pattern used by other trigger functions

  3. Changes
    - Drop and recreate record_transfer_balance_change with SECURITY DEFINER
*/

-- Drop the existing function
DROP FUNCTION IF EXISTS record_transfer_balance_change() CASCADE;

-- Recreate with SECURITY DEFINER
CREATE OR REPLACE FUNCTION record_transfer_balance_change()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_source_current_balance numeric;
  v_dest_current_balance numeric;
  v_source_new_balance numeric;
  v_dest_new_balance numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Get current balances
    v_source_current_balance := COALESCE(get_current_balance(NEW.source_account_id), 0);
    v_dest_current_balance := COALESCE(get_current_balance(NEW.destination_account_id), 0);
    
    -- Calculate new balances
    v_source_new_balance := v_source_current_balance - NEW.amount;
    v_dest_new_balance := v_dest_current_balance + NEW.amount;
    
    -- Insert history record for source account (decrease)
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
      NEW.source_account_id,
      v_source_current_balance,
      v_source_new_balance,
      -NEW.amount,
      NEW.id,
      'bank_account_transfers',
      NEW.transfer_date::timestamptz,
      'transfer_out'
    );
    
    -- Insert history record for destination account (increase)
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
      NEW.destination_account_id,
      v_dest_current_balance,
      v_dest_new_balance,
      NEW.amount,
      NEW.id,
      'bank_account_transfers',
      NEW.transfer_date::timestamptz,
      'transfer_in'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Reverse the old transfer first
    v_source_current_balance := COALESCE(get_current_balance(OLD.source_account_id), 0);
    v_dest_current_balance := COALESCE(get_current_balance(OLD.destination_account_id), 0);
    
    -- Reverse source account (add back the amount)
    v_source_new_balance := v_source_current_balance + OLD.amount;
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
      OLD.source_account_id,
      v_source_current_balance,
      v_source_new_balance,
      OLD.amount,
      OLD.id,
      'bank_account_transfers',
      now(),
      'transfer_reversed'
    );
    
    -- Reverse destination account (subtract the amount)
    v_dest_new_balance := v_dest_current_balance - OLD.amount;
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
      OLD.destination_account_id,
      v_dest_current_balance,
      v_dest_new_balance,
      -OLD.amount,
      OLD.id,
      'bank_account_transfers',
      now(),
      'transfer_reversed'
    );
    
    -- Apply the new transfer
    v_source_current_balance := COALESCE(get_current_balance(NEW.source_account_id), 0);
    v_dest_current_balance := COALESCE(get_current_balance(NEW.destination_account_id), 0);
    
    -- Decrease from new source account
    v_source_new_balance := v_source_current_balance - NEW.amount;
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
      NEW.source_account_id,
      v_source_current_balance,
      v_source_new_balance,
      -NEW.amount,
      NEW.id,
      'bank_account_transfers',
      NEW.transfer_date::timestamptz,
      'transfer_out'
    );
    
    -- Increase to new destination account
    v_dest_new_balance := v_dest_current_balance + NEW.amount;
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
      NEW.destination_account_id,
      v_dest_current_balance,
      v_dest_new_balance,
      NEW.amount,
      NEW.id,
      'bank_account_transfers',
      NEW.transfer_date::timestamptz,
      'transfer_in'
    );
    
  ELSIF TG_OP = 'DELETE' THEN
    -- Reverse the transfer
    v_source_current_balance := COALESCE(get_current_balance(OLD.source_account_id), 0);
    v_dest_current_balance := COALESCE(get_current_balance(OLD.destination_account_id), 0);
    
    -- Return money to source account
    v_source_new_balance := v_source_current_balance + OLD.amount;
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
      OLD.source_account_id,
      v_source_current_balance,
      v_source_new_balance,
      OLD.amount,
      OLD.id,
      'bank_account_transfers',
      now(),
      'transfer_deleted'
    );
    
    -- Remove money from destination account
    v_dest_new_balance := v_dest_current_balance - OLD.amount;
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
      OLD.destination_account_id,
      v_dest_current_balance,
      v_dest_new_balance,
      -OLD.amount,
      OLD.id,
      'bank_account_transfers',
      now(),
      'transfer_deleted'
    );
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER transfer_balance_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON bank_account_transfers
  FOR EACH ROW
  EXECUTE FUNCTION record_transfer_balance_change();
