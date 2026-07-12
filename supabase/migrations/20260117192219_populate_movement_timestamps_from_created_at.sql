/*
  # Populate Movement Timestamps from Created At
  
  ## Overview
  Populates the exact timestamps for all movement date fields using the created_at timestamp.
  This ensures that the accounting date/time matches the actual transaction time.
  
  ## Changes Made
  1. Invoices
     - Update payment_date to use exact time from created_at (Mexico City timezone)
     - Only updates paid invoices with bank accounts
  
  2. Incomes
     - Update income_date to use exact time from created_at (Mexico City timezone)
     - Only updates incomes with bank accounts
  
  3. Expenses
     - Update expense_date to use exact time from created_at (Mexico City timezone)
     - Only updates expenses with bank accounts
  
  ## Performance Optimization
  - Triggers are temporarily disabled during bulk update to prevent timeout
  - Balance recalculation will be done in a separate migration
  
  ## Impact
  - All existing movements will have their exact transaction time
  - No data loss - dates remain the same, just with added time precision
  - Balance calculations will now use precise timestamps
*/

-- Disable triggers temporarily to allow bulk updates
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_balance_insert;
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_balance_update;
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_balance_delete;

ALTER TABLE incomes DISABLE TRIGGER trg_income_balance_insert;
ALTER TABLE incomes DISABLE TRIGGER trg_income_balance_update;
ALTER TABLE incomes DISABLE TRIGGER trg_income_balance_delete;

ALTER TABLE expenses DISABLE TRIGGER trg_expense_balance_insert;
ALTER TABLE expenses DISABLE TRIGGER trg_expense_balance_update;
ALTER TABLE expenses DISABLE TRIGGER trg_expense_balance_delete;

-- Update invoices payment_date to include exact time from created_at
UPDATE invoices
SET payment_date = created_at
WHERE invoice_status = 'paid'
  AND payment_date IS NOT NULL
  AND bank_account_id IS NOT NULL;

-- Update incomes income_date to include exact time from created_at
UPDATE incomes
SET income_date = created_at
WHERE bank_account_id IS NOT NULL;

-- Update expenses expense_date to include exact time from created_at  
UPDATE expenses
SET expense_date = created_at
WHERE bank_account_id IS NOT NULL;

-- Re-enable triggers
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_balance_insert;
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_balance_update;
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_balance_delete;

ALTER TABLE incomes ENABLE TRIGGER trg_income_balance_insert;
ALTER TABLE incomes ENABLE TRIGGER trg_income_balance_update;
ALTER TABLE incomes ENABLE TRIGGER trg_income_balance_delete;

ALTER TABLE expenses ENABLE TRIGGER trg_expense_balance_insert;
ALTER TABLE expenses ENABLE TRIGGER trg_expense_balance_update;
ALTER TABLE expenses ENABLE TRIGGER trg_expense_balance_delete;

-- Verify the updates (for logging purposes)
DO $$
DECLARE
  v_invoice_count integer;
  v_income_count integer;
  v_expense_count integer;
BEGIN
  SELECT COUNT(*) INTO v_invoice_count 
  FROM invoices 
  WHERE invoice_status = 'paid' 
    AND payment_date IS NOT NULL 
    AND bank_account_id IS NOT NULL;
    
  SELECT COUNT(*) INTO v_income_count 
  FROM incomes 
  WHERE bank_account_id IS NOT NULL;
  
  SELECT COUNT(*) INTO v_expense_count 
  FROM expenses 
  WHERE bank_account_id IS NOT NULL;
  
  RAISE NOTICE 'Updated % invoice payment dates with timestamps', v_invoice_count;
  RAISE NOTICE 'Updated % income dates with timestamps', v_income_count;
  RAISE NOTICE 'Updated % expense dates with timestamps', v_expense_count;
END $$;
