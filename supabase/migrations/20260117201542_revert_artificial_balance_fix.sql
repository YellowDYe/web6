/*
  # Revert Artificial Balance Fix
  
  1. Problem
    - Previous migration artificially set BA1's initial_balance and reconciliation_date
    - This doesn't fix the underlying issue for other accounts
    - Need to revert and fix the balance calculation functions instead
  
  2. Changes
    - Set bank_accounts to use earliest date (reconciliation system will take over)
    - Clear all balance_after_movement values to prepare for proper recalculation
  
  3. Security
    - No RLS changes
*/

-- Reset bank_accounts - the reconciliation_date will be overridden by functions
-- Set to a very early date since the functions will look at bank_account_reconciliations
UPDATE bank_accounts
SET 
  initial_balance = 0.00,
  reconciliation_date = '1970-01-01 00:00:00-06'::timestamptz,
  updated_at = now()
WHERE account_id IN ('BA1', 'BA2', 'BA3', 'BA4');

-- Clear all balances to prepare for proper recalculation using reconciliations
UPDATE invoices
SET balance_after_movement = NULL
WHERE bank_account_id IS NOT NULL;

UPDATE expenses
SET balance_after_movement = NULL
WHERE bank_account_id IS NOT NULL
  AND COALESCE(is_reconciliation_adjustment, false) = false;

UPDATE incomes
SET balance_after_movement = NULL
WHERE bank_account_id IS NOT NULL
  AND COALESCE(is_reconciliation_adjustment, false) = false;
