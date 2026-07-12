/*
  # Fix Balance Reset - Disable Triggers During Reset
  
  1. Changes
    - Temporarily disable all movement triggers
    - Reset all account_balances to reconciliation + movements
    - Re-enable all movement triggers
  
  2. Purpose
    - Prevent double-counting during balance reset
    - Establish correct balances
*/

-- Disable all movement triggers temporarily
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_insert;
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_update;
ALTER TABLE invoices DISABLE TRIGGER trg_invoice_delete;
ALTER TABLE expenses DISABLE TRIGGER trg_expense_insert;
ALTER TABLE expenses DISABLE TRIGGER trg_expense_update;
ALTER TABLE expenses DISABLE TRIGGER trg_expense_delete;
ALTER TABLE incomes DISABLE TRIGGER trg_income_insert;
ALTER TABLE incomes DISABLE TRIGGER trg_income_update;
ALTER TABLE incomes DISABLE TRIGGER trg_income_delete;
ALTER TABLE bank_account_transfers DISABLE TRIGGER trg_transfer_insert;
ALTER TABLE bank_account_transfers DISABLE TRIGGER trg_transfer_update;
ALTER TABLE bank_account_transfers DISABLE TRIGGER trg_transfer_delete;

-- Clear all account balances first
DELETE FROM account_balances;

-- Step 1: Reset all accounts to their latest reconciliation balance
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN (
    SELECT DISTINCT ON (r.bank_account_id)
      r.bank_account_id,
      r.new_balance,
      r.reconciliation_date,
      r.id as reconciliation_id
    FROM bank_account_reconciliations r
    ORDER BY r.bank_account_id, r.reconciliation_date DESC, r.created_at DESC
  )
  LOOP
    INSERT INTO account_balances (
      account_id, 
      current_balance, 
      last_movement_date, 
      last_movement_id, 
      last_movement_table
    )
    VALUES (
      rec.bank_account_id,
      rec.new_balance,
      rec.reconciliation_date,
      rec.reconciliation_id,
      'bank_account_reconciliations'
    );
      
    RAISE NOTICE 'Reset account % to balance % from reconciliation on %', 
      rec.bank_account_id, rec.new_balance, rec.reconciliation_date;
  END LOOP;
END $$;

-- Step 2: Replay all real movements after each account's reconciliation date
DO $$
DECLARE
  rec RECORD;
  latest_recon_date timestamptz;
BEGIN
  FOR rec IN (
    SELECT DISTINCT account_id FROM account_balances
  )
  LOOP
    SELECT COALESCE(MAX(reconciliation_date), '1900-01-01'::timestamptz)
    INTO latest_recon_date
    FROM bank_account_reconciliations
    WHERE bank_account_id = rec.account_id;
    
    -- Apply all paid invoices after reconciliation date
    UPDATE account_balances ab
    SET current_balance = current_balance + (
      SELECT COALESCE(SUM(i.total_amount), 0)
      FROM invoices i
      WHERE i.bank_account_id = rec.account_id
        AND i.invoice_status = 'PAID'
        AND COALESCE(i.payment_date, i.invoice_date::timestamptz) > latest_recon_date
    )
    WHERE ab.account_id = rec.account_id;
    
    -- Apply all real expenses after reconciliation date
    UPDATE account_balances ab
    SET current_balance = current_balance - (
      SELECT COALESCE(SUM(e.expense_total), 0)
      FROM expenses e
      WHERE e.bank_account_id = rec.account_id
        AND (e.is_transfer = false OR e.is_transfer IS NULL)
        AND (e.is_reconciliation_adjustment = false OR e.is_reconciliation_adjustment IS NULL)
        AND e.expense_date > latest_recon_date
    )
    WHERE ab.account_id = rec.account_id;
    
    -- Apply all real incomes after reconciliation date
    UPDATE account_balances ab
    SET current_balance = current_balance + (
      SELECT COALESCE(SUM(i.income_amount), 0)
      FROM incomes i
      WHERE i.bank_account_id = rec.account_id
        AND (i.is_transfer = false OR i.is_transfer IS NULL)
        AND (i.is_reconciliation_adjustment = false OR i.is_reconciliation_adjustment IS NULL)
        AND COALESCE(i.payment_date, i.income_date) > latest_recon_date
    )
    WHERE ab.account_id = rec.account_id;
    
    -- Apply all transfers out after reconciliation date
    UPDATE account_balances ab
    SET current_balance = current_balance - (
      SELECT COALESCE(SUM(t.amount), 0)
      FROM bank_account_transfers t
      WHERE t.source_account_id = rec.account_id
        AND t.transfer_date::timestamptz > latest_recon_date
    )
    WHERE ab.account_id = rec.account_id;
    
    -- Apply all transfers in after reconciliation date
    UPDATE account_balances ab
    SET current_balance = current_balance + (
      SELECT COALESCE(SUM(t.amount), 0)
      FROM bank_account_transfers t
      WHERE t.destination_account_id = rec.account_id
        AND t.transfer_date::timestamptz > latest_recon_date
    )
    WHERE ab.account_id = rec.account_id;
    
    RAISE NOTICE 'Replayed movements for account % from %', rec.account_id, latest_recon_date;
  END LOOP;
END $$;

-- Re-enable all movement triggers
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_insert;
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_update;
ALTER TABLE invoices ENABLE TRIGGER trg_invoice_delete;
ALTER TABLE expenses ENABLE TRIGGER trg_expense_insert;
ALTER TABLE expenses ENABLE TRIGGER trg_expense_update;
ALTER TABLE expenses ENABLE TRIGGER trg_expense_delete;
ALTER TABLE incomes ENABLE TRIGGER trg_income_insert;
ALTER TABLE incomes ENABLE TRIGGER trg_income_update;
ALTER TABLE incomes ENABLE TRIGGER trg_income_delete;
ALTER TABLE bank_account_transfers ENABLE TRIGGER trg_transfer_insert;
ALTER TABLE bank_account_transfers ENABLE TRIGGER trg_transfer_update;
ALTER TABLE bank_account_transfers ENABLE TRIGGER trg_transfer_delete;
