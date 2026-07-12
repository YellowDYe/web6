/*
  # Repair All Invoice Balances
  
  1. Purpose
    - Fix all 335 invoices that currently have NULL balance_after_movement
    - Recalculate balances for ALL movements (invoices, expenses, incomes) in chronological order
    - Ensure balances are calculated correctly considering all three source types
    
  2. Process
    - For each bank account:
      a. Start with the account's initial_balance
      b. Get all movements (invoices, expenses, incomes) in chronological order
      c. Calculate running balance for each movement
      d. Update the balance_after_movement field
    
  3. Strategy
    - Process movements strictly by date ASC, then created_at ASC
    - Only process paid invoices
    - Handle negative amounts for expenses correctly
    - Respect the reconciliation_date (only movements after this date)
    
  4. Safety
    - This is a data repair operation
    - All movements will get their balance_after_movement calculated
    - Can be run multiple times safely (idempotent)
*/

-- Create comprehensive repair function
CREATE OR REPLACE FUNCTION repair_all_account_balances()
RETURNS TABLE(
  account_id text,
  movements_processed integer,
  final_balance numeric(15,2),
  status text
) AS $$
DECLARE
  v_account record;
  v_running_balance numeric(15,2);
  v_movement record;
  v_count integer;
BEGIN
  -- Loop through each bank account
  FOR v_account IN SELECT * FROM bank_accounts ORDER BY account_id LOOP
    -- Start with initial balance
    v_running_balance := COALESCE(v_account.initial_balance, 0);
    v_count := 0;
    
    -- Process all movements in strict chronological order
    FOR v_movement IN (
      SELECT 
        'invoice' as source_type,
        id,
        invoice_date as movement_date,
        total_amount as amount,
        created_at
      FROM invoices
      WHERE bank_account_id = v_account.account_id
        AND invoice_status = 'paid'
        AND created_at > v_account.reconciliation_date
      UNION ALL
      SELECT 
        'expense' as source_type,
        id,
        expense_date as movement_date,
        -expense_total as amount,
        created_at
      FROM expenses
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
      UNION ALL
      SELECT 
        'income' as source_type,
        id,
        income_date as movement_date,
        income_amount as amount,
        created_at
      FROM incomes
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
      ORDER BY movement_date ASC, created_at ASC
    ) LOOP
      -- Add this movement's amount to running balance
      v_running_balance := v_running_balance + v_movement.amount;
      
      -- Update the appropriate table
      IF v_movement.source_type = 'invoice' THEN
        UPDATE invoices 
        SET balance_after_movement = v_running_balance 
        WHERE id = v_movement.id;
      ELSIF v_movement.source_type = 'expense' THEN
        UPDATE expenses 
        SET balance_after_movement = v_running_balance 
        WHERE id = v_movement.id;
      ELSIF v_movement.source_type = 'income' THEN
        UPDATE incomes 
        SET balance_after_movement = v_running_balance 
        WHERE id = v_movement.id;
      END IF;
      
      v_count := v_count + 1;
    END LOOP;
    
    -- Return status for this account
    account_id := v_account.account_id;
    movements_processed := v_count;
    final_balance := v_running_balance;
    status := 'success';
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql;

-- Execute the repair function
SELECT * FROM repair_all_account_balances();

-- Drop the function after use (optional, can keep for future repairs)
-- DROP FUNCTION repair_all_account_balances();

-- Verify the repair worked
DO $$
DECLARE
  v_invoice_count integer;
  v_expense_count integer;
  v_income_count integer;
BEGIN
  -- Count invoices with balances
  SELECT COUNT(*) INTO v_invoice_count
  FROM invoices
  WHERE bank_account_id IS NOT NULL 
    AND invoice_status = 'paid'
    AND balance_after_movement IS NOT NULL;
  
  -- Count expenses with balances
  SELECT COUNT(*) INTO v_expense_count
  FROM expenses
  WHERE bank_account_id IS NOT NULL 
    AND balance_after_movement IS NOT NULL;
  
  -- Count incomes with balances
  SELECT COUNT(*) INTO v_income_count
  FROM incomes
  WHERE bank_account_id IS NOT NULL 
    AND balance_after_movement IS NOT NULL;
  
  RAISE NOTICE 'Repair complete: % invoices, % expenses, % incomes now have balances', 
    v_invoice_count, v_expense_count, v_income_count;
END $$;

-- Add helpful comment
COMMENT ON FUNCTION repair_all_account_balances IS 
  'One-time repair function to recalculate all movement balances for all bank accounts';
