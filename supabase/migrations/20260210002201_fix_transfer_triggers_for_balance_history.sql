/*
  # Fix Transfer Triggers for Balance History System
  
  1. Problem
    - Transfer triggers still trying to UPDATE current_balance column
    - That column no longer exists after balance history refactor
    - account_balances is now a history table with INSERT-only pattern
  
  2. Solution
    - Drop old transfer trigger functions
    - Create new transfer trigger functions following expense/income pattern
    - Use get_current_balance() function
    - INSERT new history rows instead of UPDATE
    - Handle INSERT, UPDATE, DELETE operations properly
  
  3. Changes
    - Drops: handle_transfer_insert, handle_transfer_update, handle_transfer_delete
    - Creates: record_transfer_balance_change function
    - Uses: previous_balance, new_balance, balance_change columns
*/

-- Drop old triggers
DROP TRIGGER IF EXISTS trg_transfer_insert ON bank_account_transfers;
DROP TRIGGER IF EXISTS trg_transfer_update ON bank_account_transfers;
DROP TRIGGER IF EXISTS trg_transfer_delete ON bank_account_transfers;

-- Drop old functions
DROP FUNCTION IF EXISTS handle_transfer_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_transfer_update() CASCADE;
DROP FUNCTION IF EXISTS handle_transfer_delete() CASCADE;

-- Create new transfer trigger function following the balance history pattern
CREATE OR REPLACE FUNCTION record_transfer_balance_change()
RETURNS TRIGGER AS $$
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

-- Create the trigger
CREATE TRIGGER transfer_balance_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON bank_account_transfers
  FOR EACH ROW
  EXECUTE FUNCTION record_transfer_balance_change();
