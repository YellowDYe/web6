/*
  # Populate Initial Account Balances

  1. Actions
    - For each bank account, find the most recent reconciliation
    - Insert initial row in account_balances using reconciliation balance
    - If no reconciliation exists, use initial_balance from bank_accounts table
    - Set last_movement_date to the reconciliation date
    - Initialize version to 1

  2. Purpose
    - Establish the starting point for balance tracking
    - Use the most recent reconciliation as the source of truth
    - Prepare for the new simple balance tracking system
*/

-- Populate account_balances from most recent reconciliations
INSERT INTO account_balances (
  account_id,
  current_balance,
  last_movement_date,
  version
)
SELECT 
  ba.account_id,
  COALESCE(
    (
      SELECT new_balance
      FROM bank_account_reconciliations
      WHERE bank_account_id = ba.account_id
      ORDER BY reconciliation_date DESC, created_at DESC
      LIMIT 1
    ),
    ba.initial_balance
  ) as current_balance,
  COALESCE(
    (
      SELECT reconciliation_date
      FROM bank_account_reconciliations
      WHERE bank_account_id = ba.account_id
      ORDER BY reconciliation_date DESC, created_at DESC
      LIMIT 1
    ),
    '2025-01-01 00:00:00-06'::timestamptz
  ) as last_movement_date,
  1 as version
FROM bank_accounts ba
ON CONFLICT (account_id) DO NOTHING;

-- Log the populated balances
DO $$
DECLARE
  balance_record RECORD;
BEGIN
  RAISE NOTICE 'Populated account balances:';
  FOR balance_record IN 
    SELECT account_id, current_balance, last_movement_date
    FROM account_balances
    ORDER BY account_id
  LOOP
    RAISE NOTICE 'Account %: Balance = %, Last Movement = %',
      balance_record.account_id,
      balance_record.current_balance,
      balance_record.last_movement_date;
  END LOOP;
END $$;
