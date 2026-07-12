/*
  # Fix Transfer Triggers Column Names
  
  1. Changes
    - Update transfer trigger functions to use correct column names
    - source_account_id instead of from_account_id
    - destination_account_id instead of to_account_id
    - amount instead of transfer_amount
  
  2. Purpose
    - Fix column name mismatches in transfer triggers
*/

-- Drop existing triggers first
DROP TRIGGER IF EXISTS trg_transfer_insert ON bank_account_transfers;
DROP TRIGGER IF EXISTS trg_transfer_update ON bank_account_transfers;
DROP TRIGGER IF EXISTS trg_transfer_delete ON bank_account_transfers;

-- Function to handle transfer insert
CREATE OR REPLACE FUNCTION handle_transfer_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Decrease balance from source account
  UPDATE account_balances
  SET 
    current_balance = current_balance - NEW.amount,
    last_movement_date = NEW.transfer_date::timestamptz,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.source_account_id;
  
  -- Increase balance in destination account
  UPDATE account_balances
  SET 
    current_balance = current_balance + NEW.amount,
    last_movement_date = NEW.transfer_date::timestamptz,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.destination_account_id;
  
  -- Create entries if accounts don't exist in account_balances
  INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
  VALUES (NEW.source_account_id, -NEW.amount, NEW.transfer_date::timestamptz, NEW.id, 'bank_account_transfers')
  ON CONFLICT (account_id) DO NOTHING;
  
  INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
  VALUES (NEW.destination_account_id, NEW.amount, NEW.transfer_date::timestamptz, NEW.id, 'bank_account_transfers')
  ON CONFLICT (account_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle transfer update
CREATE OR REPLACE FUNCTION handle_transfer_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Reverse the old transfer first
  -- Increase balance back in source account
  UPDATE account_balances
  SET current_balance = current_balance + OLD.amount
  WHERE account_id = OLD.source_account_id;
  
  -- Decrease balance back in destination account
  UPDATE account_balances
  SET current_balance = current_balance - OLD.amount
  WHERE account_id = OLD.destination_account_id;
  
  -- Apply the new transfer
  -- Decrease balance from new source account
  UPDATE account_balances
  SET 
    current_balance = current_balance - NEW.amount,
    last_movement_date = NEW.transfer_date::timestamptz,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.source_account_id;
  
  -- Increase balance in new destination account
  UPDATE account_balances
  SET 
    current_balance = current_balance + NEW.amount,
    last_movement_date = NEW.transfer_date::timestamptz,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.destination_account_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle transfer delete
CREATE OR REPLACE FUNCTION handle_transfer_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Reverse the transfer
  -- Increase balance back in source account
  UPDATE account_balances
  SET current_balance = current_balance + OLD.amount
  WHERE account_id = OLD.source_account_id;
  
  -- Decrease balance back in destination account
  UPDATE account_balances
  SET current_balance = current_balance - OLD.amount
  WHERE account_id = OLD.destination_account_id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER trg_transfer_insert
  AFTER INSERT ON bank_account_transfers
  FOR EACH ROW
  EXECUTE FUNCTION handle_transfer_insert();

CREATE TRIGGER trg_transfer_update
  AFTER UPDATE ON bank_account_transfers
  FOR EACH ROW
  EXECUTE FUNCTION handle_transfer_update();

CREATE TRIGGER trg_transfer_delete
  AFTER DELETE ON bank_account_transfers
  FOR EACH ROW
  EXECUTE FUNCTION handle_transfer_delete();
