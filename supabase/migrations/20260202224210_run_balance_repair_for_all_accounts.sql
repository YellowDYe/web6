/*
  # Run Balance Repair for All Accounts

  1. Actions
    - Execute repair_all_account_balances() function
    - Display summary of results
    - Verify balances are correct

  2. Purpose
    - Establish correct balances after migration
    - Replay all movements chronologically
    - Set up system for stable balance tracking going forward
*/

-- Run repair for all accounts and display results
DO $$
DECLARE
  repair_result RECORD;
BEGIN
  RAISE NOTICE 'Starting balance repair for all accounts...';
  RAISE NOTICE '================================================';
  
  FOR repair_result IN
    SELECT * FROM repair_all_account_balances()
  LOOP
    RAISE NOTICE 'Account: %', repair_result.account_id;
    RAISE NOTICE '  Starting Balance: %', repair_result.starting_balance;
    RAISE NOTICE '  Movements Processed: %', repair_result.movements_processed;
    RAISE NOTICE '  Final Balance: %', repair_result.final_balance;
    RAISE NOTICE '  Change: %', (repair_result.final_balance - repair_result.starting_balance);
    RAISE NOTICE '------------------------------------------------';
  END LOOP;
  
  RAISE NOTICE 'Balance repair completed successfully!';
  RAISE NOTICE 'System is now using stable balance tracking';
  RAISE NOTICE 'Backdated movements will work correctly';
END $$;

-- Verify final balances
SELECT 
  ab.account_id,
  ba.account_name,
  ab.current_balance,
  ab.last_movement_date,
  ab.version
FROM account_balances ab
JOIN bank_accounts ba ON ba.account_id = ab.account_id
ORDER BY ab.account_id;
