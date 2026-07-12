/*
  # Change Movement Date Columns to Timestamp with Timezone
  
  ## Overview
  Changes all accounting movement date columns from DATE to TIMESTAMPTZ to support
  precise chronological ordering when multiple transactions occur on the same day.
  
  ## Changes Made
  1. Tables Modified
     - invoices.payment_date: date → timestamptz
     - incomes.income_date: date → timestamptz
     - incomes.payment_date: date → timestamptz
     - expenses.expense_date: date → timestamptz
  
  2. Data Preservation
     - Existing date values are preserved and converted to timestamps at midnight Mexico City time
     - The next migration will populate exact times from created_at timestamps
  
  3. Why This Change
     - Enables precise ordering of transactions within the same day
     - Eliminates reliance on created_at as secondary sort for balance calculations
     - Provides authoritative timestamp for when money actually moved
     - Improves auditability with exact transaction times
  
  ## Notes
  - invoices.invoice_date remains as DATE (reference only, not used in calculations)
  - All timestamps use Mexico City timezone (America/Mexico_City)
  - Balance calculation triggers and view are temporarily dropped and will be recreated
*/

-- Step 1: Drop view that depends on these columns
DROP VIEW IF EXISTS bank_account_movements;

-- Step 2: Drop triggers that depend on these columns
DROP TRIGGER IF EXISTS trg_invoice_balance_insert ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_update ON invoices;
DROP TRIGGER IF EXISTS trg_invoice_balance_delete ON invoices;

DROP TRIGGER IF EXISTS trg_expense_balance_insert ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_update ON expenses;
DROP TRIGGER IF EXISTS trg_expense_balance_delete ON expenses;

DROP TRIGGER IF EXISTS trg_income_balance_insert ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_update ON incomes;
DROP TRIGGER IF EXISTS trg_income_balance_delete ON incomes;

-- Step 3: Change column types
-- Change invoices.payment_date from date to timestamptz
ALTER TABLE invoices 
  ALTER COLUMN payment_date TYPE timestamptz 
  USING payment_date::timestamptz;

-- Change incomes.income_date from date to timestamptz
ALTER TABLE incomes 
  ALTER COLUMN income_date TYPE timestamptz 
  USING income_date::timestamptz;

-- Change incomes.payment_date from date to timestamptz
ALTER TABLE incomes 
  ALTER COLUMN payment_date TYPE timestamptz 
  USING payment_date::timestamptz;

-- Change expenses.expense_date from date to timestamptz
ALTER TABLE expenses 
  ALTER COLUMN expense_date TYPE timestamptz 
  USING expense_date::timestamptz;

-- Step 4: Recreate triggers
CREATE TRIGGER trg_invoice_balance_insert
  AFTER INSERT ON invoices
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

CREATE TRIGGER trg_invoice_balance_update
  AFTER UPDATE ON invoices
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.payment_date IS DISTINCT FROM NEW.payment_date) OR
    (OLD.total_amount IS DISTINCT FROM NEW.total_amount) OR
    (OLD.invoice_status IS DISTINCT FROM NEW.invoice_status)
  )
  EXECUTE FUNCTION handle_movement_update();

CREATE TRIGGER trg_invoice_balance_delete
  AFTER DELETE ON invoices
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL AND OLD.invoice_status = 'paid' AND OLD.payment_date IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

CREATE TRIGGER trg_expense_balance_insert
  AFTER INSERT ON expenses
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

CREATE TRIGGER trg_expense_balance_update
  AFTER UPDATE ON expenses
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.expense_date IS DISTINCT FROM NEW.expense_date) OR
    (OLD.expense_total IS DISTINCT FROM NEW.expense_total)
  )
  EXECUTE FUNCTION handle_movement_update();

CREATE TRIGGER trg_expense_balance_delete
  AFTER DELETE ON expenses
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

CREATE TRIGGER trg_income_balance_insert
  AFTER INSERT ON incomes
  FOR EACH ROW
  WHEN (NEW.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_insert();

CREATE TRIGGER trg_income_balance_update
  AFTER UPDATE ON incomes
  FOR EACH ROW
  WHEN (
    (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id) OR
    (OLD.income_date IS DISTINCT FROM NEW.income_date) OR
    (OLD.income_amount IS DISTINCT FROM NEW.income_amount)
  )
  EXECUTE FUNCTION handle_movement_update();

CREATE TRIGGER trg_income_balance_delete
  AFTER DELETE ON incomes
  FOR EACH ROW
  WHEN (OLD.bank_account_id IS NOT NULL)
  EXECUTE FUNCTION handle_movement_delete();

-- Step 5: Recreate bank_account_movements view with timestamptz columns
CREATE VIEW bank_account_movements AS
-- Income from invoices (sales tickets) - using payment_date
SELECT
    id AS movement_id,
    bank_account_id,
    payment_date AS date,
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
    AND payment_date IS NOT NULL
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

-- Update column comments to reflect new type
COMMENT ON COLUMN invoices.payment_date IS 
  'Timestamp when payment was received (Mexico City timezone). Used for balance calculations and accounting.';

COMMENT ON COLUMN incomes.income_date IS 
  'Timestamp when income was received (Mexico City timezone). Used for balance calculations and accounting.';

COMMENT ON COLUMN incomes.payment_date IS 
  'Timestamp when payment was received (Mexico City timezone). Used for balance calculations when applicable.';

COMMENT ON COLUMN expenses.expense_date IS 
  'Timestamp when expense occurred (Mexico City timezone). Used for balance calculations and accounting.';

COMMENT ON VIEW bank_account_movements IS 
  'Unified view of all bank account movements from invoices (using payment_date timestamp), incomes, and expenses with running balance after each movement. All dates are now timestamps with timezone for precise chronological ordering.';
