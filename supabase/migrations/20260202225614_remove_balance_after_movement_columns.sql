/*
  # Remove balance_after_movement columns
  
  1. Changes
    - Drop the bank_account_movements view (will be recreated later without balance_after_movement)
    - Drop `balance_after_movement` column from `invoices` table
    - Drop `balance_after_movement` column from `expenses` table
    - Drop `balance_after_movement` column from `incomes` table
  
  2. Purpose
    - These columns are no longer needed with the new simplified balance system
    - Balances are now tracked centrally in the account_balances table
*/

-- Drop the bank_account_movements view first
DROP VIEW IF EXISTS bank_account_movements CASCADE;

-- Drop balance_after_movement from invoices
ALTER TABLE invoices 
DROP COLUMN IF EXISTS balance_after_movement;

-- Drop balance_after_movement from expenses
ALTER TABLE expenses 
DROP COLUMN IF EXISTS balance_after_movement;

-- Drop balance_after_movement from incomes
ALTER TABLE incomes 
DROP COLUMN IF EXISTS balance_after_movement;
