/*
  # Rebuild Bank Account Movements View
  
  1. Changes
    - Recreate bank_account_movements view without balance_after_movement column
    - Exclude reconciliation adjustments and transfers from expenses/incomes
    - Include real transfers from bank_account_transfers table
    - Show all real financial movements
  
  2. Purpose
    - Provides clean view of all actual financial movements
    - Excludes system adjustments that don't represent real money flow
    - Includes transfers as separate movement type
*/

CREATE OR REPLACE VIEW bank_account_movements AS
-- Invoices (only PAID invoices)
SELECT 
  i.id::text as movement_id,
  i.bank_account_id,
  COALESCE(i.payment_date, i.invoice_date::timestamptz) as date,
  'Factura ' || i.invoice_id || ' - ' || i.customer_name as description,
  i.total_amount as amount,
  'income' as type,
  'invoice' as source_type,
  i.invoice_id::text as source_id,
  i.created_at
FROM invoices i
WHERE i.invoice_status = 'PAID'
  AND i.bank_account_id IS NOT NULL

UNION ALL

-- Expenses (excluding transfers and reconciliation adjustments)
SELECT 
  e.id::text as movement_id,
  e.bank_account_id,
  e.expense_date as date,
  e.expense_name as description,
  e.expense_total as amount,
  'expense' as type,
  'expense' as source_type,
  e.expense_id::text as source_id,
  e.created_at
FROM expenses e
WHERE e.bank_account_id IS NOT NULL
  AND (e.is_transfer = false OR e.is_transfer IS NULL)
  AND (e.is_reconciliation_adjustment = false OR e.is_reconciliation_adjustment IS NULL)

UNION ALL

-- Incomes (excluding transfers and reconciliation adjustments)
SELECT 
  i.id::text as movement_id,
  i.bank_account_id,
  COALESCE(i.payment_date, i.income_date) as date,
  i.income_description as description,
  i.income_amount as amount,
  'income' as type,
  'income' as source_type,
  i.income_id::text as source_id,
  i.created_at
FROM incomes i
WHERE i.bank_account_id IS NOT NULL
  AND (i.is_transfer = false OR i.is_transfer IS NULL)
  AND (i.is_reconciliation_adjustment = false OR i.is_reconciliation_adjustment IS NULL)

UNION ALL

-- Transfers FROM account (shown as expense)
SELECT 
  t.id::text as movement_id,
  t.source_account_id as bank_account_id,
  t.transfer_date::timestamptz as date,
  'Transferencia a ' || COALESCE(ba_to.account_name, 'Cuenta Desconocida') as description,
  t.amount as amount,
  'expense' as type,
  'transfer_out' as source_type,
  t.transfer_id::text as source_id,
  t.created_at
FROM bank_account_transfers t
LEFT JOIN bank_accounts ba_to ON ba_to.account_id = t.destination_account_id

UNION ALL

-- Transfers TO account (shown as income)
SELECT 
  t.id::text as movement_id,
  t.destination_account_id as bank_account_id,
  t.transfer_date::timestamptz as date,
  'Transferencia de ' || COALESCE(ba_from.account_name, 'Cuenta Desconocida') as description,
  t.amount as amount,
  'income' as type,
  'transfer_in' as source_type,
  t.transfer_id::text as source_id,
  t.created_at
FROM bank_account_transfers t
LEFT JOIN bank_accounts ba_from ON ba_from.account_id = t.source_account_id

ORDER BY date DESC, created_at DESC;
