/*
  # Recreate Bank Account Movements View to Include Balance
  
  1. View Recreation
    - Drop existing bank_account_movements view
    - Recreate with balance_after_movement column from all three source tables
    - Maintain all existing columns and structure
  
  2. Columns
    - movement_id: Unique identifier from source table
    - bank_account_id: Foreign key to bank_accounts
    - date: Transaction date
    - description: Transaction description
    - amount: Transaction amount (negative for expenses)
    - type: 'income' or 'expense'
    - source_type: 'invoice', 'income', or 'expense'
    - source_id: Reference ID from source table
    - balance_after_movement: Account balance after this transaction (NEW)
    - created_at: Record creation timestamp
*/

-- Drop the existing view
DROP VIEW IF EXISTS bank_account_movements;

-- Recreate with balance_after_movement column
CREATE VIEW bank_account_movements AS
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
    balance_after_movement,
    created_at
FROM
    invoices
WHERE
    bank_account_id IS NOT NULL
    AND invoice_status = 'paid'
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
  'Unified view of all bank account movements from invoices, incomes, and expenses with running balance after each movement';
