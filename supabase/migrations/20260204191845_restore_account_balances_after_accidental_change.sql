/*
  # Restore Account Balances After Accidental Change
  
  1. Problem
    - Accidentally triggered balance adjustments by updating invoice bank accounts
    - User explicitly requested NOT to touch account balances
    - Need to restore balances to their correct values from reconciliations
  
  2. Solution
    - Restore balances to match most recent reconciliation data
    - BA1 (Santander): 35,635.11 (from Feb 2 reconciliation)
    - BA2 (Mercado Pago): 52,911.00 (from Feb 4 reconciliation)
    - BA4 (PayPal): 2,208.00 (from Feb 2 reconciliation)
    - BA3 (Caja Chica): 3,600.00 (already correct)
  
  3. Important Notes
    - This manually overrides the calculated balances
    - Trigger functions have been fixed for future use
    - But existing balances restored to pre-change state
*/

-- Restore balances to match reconciliation records
UPDATE account_balances SET current_balance = 35635.11 WHERE account_id = 'BA1';
UPDATE account_balances SET current_balance = 52911.00 WHERE account_id = 'BA2';
UPDATE account_balances SET current_balance = 2208.00 WHERE account_id = 'BA4';
UPDATE account_balances SET current_balance = 3600.00 WHERE account_id = 'BA3';
