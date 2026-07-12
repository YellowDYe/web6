/*
  # Update Bank Account Movements View to Include Incomes
  
  1. View Update
    - Recreate bank_account_movements view to include income records
    - Invoice income (from invoices table)
    - Simple income (from incomes table)
    - Expenses (from expenses table, shown as negative amounts)
  
  2. Changes
    - Add UNION for incomes table records
    - Maintain existing invoice and expense records
    - All income sources show as positive amounts
    - Expenses continue to show as negative amounts
*/

CREATE OR REPLACE VIEW bank_account_movements AS
-- Income from invoices (sales tickets)
SELECT
    id AS movement_id,
    bank_account_id,
    invoice_date AS date,
    invoice_summary AS description,
    total_amount AS amount,
    'income' AS type,
    'invoice' AS source_type,
    order_id AS source_id,
    created_at
FROM
    invoices
WHERE
    bank_account_id IS NOT NULL
UNION ALL
-- Income from simple income records
SELECT
    id AS movement_id,
    bank_account_id,
    income_date AS date,
    income_description AS description,
    income_amount AS amount,
    'income' AS type,
    'income' AS source_type,
    income_id AS source_id,
    created_at
FROM
    incomes
WHERE
    bank_account_id IS NOT NULL
UNION ALL
-- Expenses (shown as negative amounts)
SELECT
    id AS movement_id,
    bank_account_id,
    expense_date AS date,
    expense_name AS description,
    -expense_total AS amount,
    'expense' AS type,
    'expense' AS source_type,
    expense_id AS source_id,
    created_at
FROM
    expenses
WHERE
    bank_account_id IS NOT NULL
ORDER BY date DESC, created_at DESC;