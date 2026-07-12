/*
  # Fix January 2, 2026 Reconciliation
  
  1. Problem
    - Reconciliation was recorded in bank_account_reconciliations table
    - Bank account balance before any transaction: 756.19
    - Reconciliation set balance to: 4,481.00
    - But bank_accounts table was not updated with new starting balance and date
    - Balance calculation functions use bank_accounts.initial_balance as starting point
  
  2. Changes
    - Update bank_accounts.initial_balance to 4,481.00
    - Update bank_accounts.reconciliation_date to Jan 2, 2026 12:45:58
    - Clear all balance_after_movement values for movements after this date
    - Recalculate all balances from January 2, 2026 onwards
  
  3. Process
    - First update the bank account settings
    - Then clear balances for all movements after reconciliation
    - Finally run the balance recalculation function
  
  4. Security
    - No changes to RLS policies
*/

-- Step 1: Update bank_accounts table with the new reconciliation baseline
UPDATE bank_accounts
SET 
  initial_balance = 4481.00,
  reconciliation_date = '2026-01-02 12:45:58.951-06'::timestamptz,
  updated_at = now()
WHERE account_id = 'BA1';

-- Step 2: Clear all balance_after_movement values for movements after reconciliation date
-- This ensures clean recalculation

-- Clear invoice balances (only for movements created after reconciliation)
UPDATE invoices
SET balance_after_movement = NULL
WHERE bank_account_id = 'BA1'
  AND created_at > '2026-01-02 12:45:58.951-06'::timestamptz;

-- Clear expense balances (excluding the reconciliation adjustment itself)
UPDATE expenses
SET balance_after_movement = NULL
WHERE bank_account_id = 'BA1'
  AND created_at > '2026-01-02 12:45:58.951-06'::timestamptz
  AND COALESCE(is_reconciliation_adjustment, false) = false;

-- Clear income balances
UPDATE incomes
SET balance_after_movement = NULL
WHERE bank_account_id = 'BA1'
  AND created_at > '2026-01-02 12:45:58.951-06'::timestamptz
  AND COALESCE(is_reconciliation_adjustment, false) = false;

-- Step 3: Recalculate all balances from scratch
-- The recalculate_account_balances function will:
-- 1. Start from initial_balance (4481.00)
-- 2. Process all movements created after reconciliation_date
-- 3. Exclude reconciliation adjustments
-- 4. Update balance_after_movement for each transaction
SELECT recalculate_account_balances(
  p_account_id := 'BA1'::text,
  p_from_date := NULL,
  p_from_timestamp := NULL
);
