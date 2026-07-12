/*
  # Populate Payment Dates for Existing Paid Invoices and Recalculate Balances
  
  1. Data Migration
    - Set payment_date = invoice_date for all existing paid invoices
    - Only update invoices where payment_date is NULL
    - Maintains idempotency (safe to run multiple times)
  
  2. Balance Recalculation
    - Recalculate balance_after_movement for all affected bank accounts
    - Use the updated payment_date values for calculations
    - Ensure balances are accurate after migration
  
  3. Process
    - Step 1: Populate payment_dates for paid invoices
    - Step 2: Get list of affected bank accounts
    - Step 3: Recalculate balances for each account from earliest affected date
  
  4. Safety
    - Uses WHERE clauses to only update what's necessary
    - Transaction-safe (all or nothing)
    - Can be run multiple times without issues
*/

-- Step 1: Populate payment_date for existing paid invoices
-- Set payment_date to invoice_date for all paid invoices that don't have a payment_date yet
UPDATE invoices
SET payment_date = invoice_date
WHERE invoice_status = 'paid'
  AND payment_date IS NULL
  AND bank_account_id IS NOT NULL;

-- Step 2: Recalculate balances for all affected bank accounts
-- Get distinct bank accounts that have invoices and recalculate from the earliest date
DO $$
DECLARE
  v_account record;
  v_earliest_date date;
BEGIN
  -- Loop through each bank account that has paid invoices
  FOR v_account IN (
    SELECT DISTINCT bank_account_id 
    FROM invoices 
    WHERE bank_account_id IS NOT NULL 
      AND invoice_status = 'paid'
      AND payment_date IS NOT NULL
  ) LOOP
    -- Find the earliest payment date for this account
    SELECT MIN(payment_date) INTO v_earliest_date
    FROM invoices
    WHERE bank_account_id = v_account.bank_account_id
      AND invoice_status = 'paid'
      AND payment_date IS NOT NULL;
    
    -- Recalculate balances from the earliest date
    PERFORM recalculate_account_balances(v_account.bank_account_id, v_earliest_date);
    
    RAISE NOTICE 'Recalculated balances for account % from date %', v_account.bank_account_id, v_earliest_date;
  END LOOP;
END $$;

-- Log completion
DO $$
DECLARE
  v_updated_count integer;
BEGIN
  SELECT COUNT(*) INTO v_updated_count
  FROM invoices
  WHERE invoice_status = 'paid'
    AND payment_date IS NOT NULL
    AND bank_account_id IS NOT NULL;
    
  RAISE NOTICE 'Payment date migration complete. Total paid invoices with payment dates: %', v_updated_count;
END $$;
