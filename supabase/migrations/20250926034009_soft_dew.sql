/*
  # Update invoice status constraint and create bank account movements view

  1. Database Changes
    - Update invoice status constraint to only allow 'draft', 'paid', 'cancelled'
    - Update existing 'sent' invoices to 'draft'
    - Create bank_account_movements view for account detail pages

  2. Bank Account Movements View
    - Combines invoices (income) and expenses (outgoing) into unified view
    - Provides comprehensive movement history for each bank account
    - Includes filtering capabilities by date, type, and amount

  3. Data Integrity
    - Ensures all existing data remains valid after constraint changes
    - Maintains referential integrity across related tables
*/

-- Update existing invoices with 'sent' status to 'draft'
UPDATE invoices 
SET invoice_status = 'draft' 
WHERE invoice_status = 'sent';

-- Drop the existing constraint
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check;

-- Add the new constraint with only 'draft', 'paid', 'cancelled'
ALTER TABLE invoices ADD CONSTRAINT invoices_status_check 
CHECK (invoice_status = ANY (ARRAY['draft'::text, 'paid'::text, 'cancelled'::text]));

-- Create bank account movements view
CREATE OR REPLACE VIEW bank_account_movements AS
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

SELECT
    id AS movement_id,
    bank_account_id,
    expense_date AS date,
    expense_name AS description,
    -expense_total AS amount, -- Negative for expenses
    'expense' AS type,
    'expense' AS source_type,
    expense_id AS source_id,
    created_at
FROM
    expenses
WHERE
    bank_account_id IS NOT NULL

ORDER BY date DESC, created_at DESC;