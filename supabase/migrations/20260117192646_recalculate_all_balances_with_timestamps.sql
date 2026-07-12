/*
  # Recalculate All Account Balances with Timestamp Ordering
  
  ## Overview
  Performs a complete recalculation of all account balances using the new timestamp-based
  balance calculation functions. This ensures all balances are accurate and properly ordered
  by exact transaction time.
  
  ## Changes Made
  1. Recalculate balances for all bank accounts
  2. Use the updated timestamp-aware balance calculation functions
  3. Ensure proper chronological ordering with new timestamp precision
  
  ## Why This Is Necessary
  - Movement date columns have been changed from date to timestamptz
  - Balance calculation functions now use timestamp comparisons
  - This recalculation ensures all existing balances are correct with new ordering
  - Resolves any balance inconsistencies from previous date-only ordering
  
  ## Impact
  - All bank account balances will be recalculated from scratch
  - Movements on the same day will now be ordered by exact timestamp
  - Reconciliation and financial reports will reflect accurate chronological order
*/

-- Recalculate balances for all bank accounts
DO $$
DECLARE
  v_account record;
  v_account_count integer := 0;
BEGIN
  -- Get all bank accounts
  FOR v_account IN 
    SELECT account_id, account_name 
    FROM bank_accounts
    ORDER BY account_id
  LOOP
    -- Recalculate balances for this account from the beginning
    PERFORM recalculate_account_balances(v_account.account_id, NULL);
    
    v_account_count := v_account_count + 1;
    
    RAISE NOTICE 'Recalculated balances for account: % (%)', v_account.account_name, v_account.account_id;
  END LOOP;
  
  RAISE NOTICE 'Balance recalculation complete for % accounts', v_account_count;
END $$;

-- Verify the recalculation by checking for any movements without balances
DO $$
DECLARE
  v_missing_invoice_balances integer;
  v_missing_expense_balances integer;
  v_missing_income_balances integer;
BEGIN
  SELECT COUNT(*) INTO v_missing_invoice_balances
  FROM invoices
  WHERE bank_account_id IS NOT NULL 
    AND invoice_status = 'paid'
    AND payment_date IS NOT NULL
    AND balance_after_movement IS NULL;
    
  SELECT COUNT(*) INTO v_missing_expense_balances
  FROM expenses
  WHERE bank_account_id IS NOT NULL
    AND balance_after_movement IS NULL;
    
  SELECT COUNT(*) INTO v_missing_income_balances
  FROM incomes
  WHERE bank_account_id IS NOT NULL
    AND balance_after_movement IS NULL;
  
  IF v_missing_invoice_balances > 0 OR v_missing_expense_balances > 0 OR v_missing_income_balances > 0 THEN
    RAISE WARNING 'Found movements without balance_after_movement: % invoices, % expenses, % incomes', 
      v_missing_invoice_balances, v_missing_expense_balances, v_missing_income_balances;
  ELSE
    RAISE NOTICE 'Verification complete: All movements have balance_after_movement calculated';
  END IF;
END $$;
