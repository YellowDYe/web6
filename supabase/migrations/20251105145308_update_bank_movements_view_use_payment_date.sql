/*
  # Update Bank Account Movements View to Use Payment Date
  
  1. View Recreation
    - Drop existing bank_account_movements view
    - Recreate with payment_date instead of invoice_date for invoice movements
    - Use payment_date for chronological ordering
    - Maintain all existing columns and structure
  
  2. Changes
    - Invoice movements now use payment_date as the date column
    - Only include invoices that have a payment_date (i.e., paid invoices)
    - Ordering uses payment_date for proper chronological sequence
    - Expense and income movements unchanged (use their original dates)
  
  3. Impact
    - All accounting views will now show actual payment dates
    - Bank balance calculations reflect when money actually moved
    - Historical accuracy improved for financial reporting
*/

-- Drop the existing view
DROP VIEW IF EXISTS bank_account_movements;

-- Recreate with payment_date for invoices
CREATE VIEW bank_account_movements AS
-- Income from invoices (sales tickets) - using payment_date
SELECT
    id AS movement_id,
    bank_account_id,
    payment_date AS date,  -- Changed from invoice_date to payment_date
    invoice_summary AS description,
    total_amount AS amount,
    'income' AS type,
    'invoice' AS source_type,
    order_id AS source_id,
    balance_after_movement,
    created_at
FROM
    invoices
WHERE
    bank_account_id IS NOT NULL
    AND invoice_status = 'paid'
    AND payment_date IS NOT NULL  -- Only include invoices with payment dates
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
    balance_after_movement,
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
    balance_after_movement,
    created_at
FROM
    expenses
WHERE
    bank_account_id IS NOT NULL
ORDER BY date DESC, created_at DESC;

-- Add helpful comment
COMMENT ON VIEW bank_account_movements IS 
  'Unified view of all bank account movements from invoices (using payment_date), incomes, and expenses with running balance after each movement. Invoices use payment_date for accurate accounting of when money was actually received.';
