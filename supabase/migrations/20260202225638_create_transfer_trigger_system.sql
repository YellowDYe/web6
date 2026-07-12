/*
  # Create Transfer Trigger System
  
  1. Changes
    - Create function to handle transfer inserts (decrease from_account, increase to_account)
    - Create function to handle transfer updates (reverse old, apply new)
    - Create function to handle transfer deletes (reverse the transfer)
    - Create triggers on bank_account_transfers table
  
  2. Purpose
    - Transfers directly manipulate account_balances without creating expenses/incomes
    - Ensures atomic balance updates for both accounts
    - Maintains balance integrity
*/

-- Function to handle transfer insert
CREATE OR REPLACE FUNCTION handle_transfer_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Decrease balance from source account
  UPDATE account_balances
  SET 
    current_balance = current_balance - NEW.transfer_amount,
    last_movement_date = NEW.transfer_date,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.from_account_id;
  
  -- Increase balance in destination account
  UPDATE account_balances
  SET 
    current_balance = current_balance + NEW.transfer_amount,
    last_movement_date = NEW.transfer_date,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.to_account_id;
  
  -- Create entries if accounts don't exist in account_balances
  INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
  VALUES (NEW.from_account_id, -NEW.transfer_amount, NEW.transfer_date, NEW.id, 'bank_account_transfers')
  ON CONFLICT (account_id) DO NOTHING;
  
  INSERT INTO account_balances (account_id, current_balance, last_movement_date, last_movement_id, last_movement_table)
  VALUES (NEW.to_account_id, NEW.transfer_amount, NEW.transfer_date, NEW.id, 'bank_account_transfers')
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
  SET current_balance = current_balance + OLD.transfer_amount
  WHERE account_id = OLD.from_account_id;
  
  -- Decrease balance back in destination account
  UPDATE account_balances
  SET current_balance = current_balance - OLD.transfer_amount
  WHERE account_id = OLD.to_account_id;
  
  -- Apply the new transfer
  -- Decrease balance from new source account
  UPDATE account_balances
  SET 
    current_balance = current_balance - NEW.transfer_amount,
    last_movement_date = NEW.transfer_date,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.from_account_id;
  
  -- Increase balance in new destination account
  UPDATE account_balances
  SET 
    current_balance = current_balance + NEW.transfer_amount,
    last_movement_date = NEW.transfer_date,
    last_movement_id = NEW.id,
    last_movement_table = 'bank_account_transfers'
  WHERE account_id = NEW.to_account_id;
  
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
  SET current_balance = current_balance + OLD.transfer_amount
  WHERE account_id = OLD.from_account_id;
  
  -- Decrease balance back in destination account
  UPDATE account_balances
  SET current_balance = current_balance - OLD.transfer_amount
  WHERE account_id = OLD.to_account_id;
  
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
