/*
  # Update Balance Calculation Functions for Timestamp Support
  
  ## Overview
  Updates all balance calculation functions to handle timestamptz columns instead of date columns.
  This enables precise chronological ordering of transactions.
  
  ## Changes Made
  1. Function Signatures
     - recalculate_account_balances: p_from_date changed from date to timestamptz
     - All internal date variables changed to timestamptz
  
  2. Comparison Logic
     - All date comparisons now use full timestamps
     - Precise ordering within the same day is now possible
     - Secondary created_at sorting is no longer needed for same-date transactions
  
  3. Trigger Functions
     - handle_movement_insert: Uses timestamp comparisons
     - handle_movement_update: Detects timestamp changes
     - handle_movement_delete: Uses timestamp for recalculation
  
  ## Benefits
  - Accurate chronological ordering of all transactions
  - No ambiguity when multiple transactions occur on the same day
  - Simpler logic since created_at secondary sort is less critical
  - More predictable balance calculations
*/

-- Drop existing functions with CASCADE to remove dependent triggers
DROP FUNCTION IF EXISTS recalculate_account_balances(text, date, timestamptz) CASCADE;
DROP FUNCTION IF EXISTS recalculate_account_balances(text, timestamptz, timestamptz) CASCADE;
DROP FUNCTION IF EXISTS handle_movement_insert() CASCADE;
DROP FUNCTION IF EXISTS handle_movement_update() CASCADE;
DROP FUNCTION IF EXISTS handle_movement_delete() CASCADE;

-- Update recalculate_account_balances function to use timestamptz
CREATE OR REPLACE FUNCTION recalculate_account_balances(
  p_account_id text,
  p_from_date timestamptz DEFAULT NULL,
  p_from_timestamp timestamptz DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_running_balance numeric(15,2);
  v_movement record;
  v_previous_balance numeric(15,2);
BEGIN
  -- Get the starting balance
  -- If we have a from_date, find the balance just before that timestamp
  IF p_from_date IS NOT NULL THEN
    -- Get the last balance before the from_date using payment_date for invoices
    SELECT balance_after_movement INTO v_previous_balance
    FROM (
      SELECT balance_after_movement, payment_date as movement_date, created_at
      FROM invoices
      WHERE bank_account_id = p_account_id 
        AND balance_after_movement IS NOT NULL
        AND payment_date IS NOT NULL
        AND payment_date < p_from_date
        AND invoice_status = 'paid'
      UNION ALL
      SELECT balance_after_movement, expense_date as movement_date, created_at
      FROM expenses
      WHERE bank_account_id = p_account_id 
        AND balance_after_movement IS NOT NULL
        AND expense_date < p_from_date
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = p_account_id 
        AND balance_after_movement IS NOT NULL
        AND income_date < p_from_date
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;
    
    v_running_balance := COALESCE(v_previous_balance, get_account_starting_balance(p_account_id));
  ELSE
    v_running_balance := get_account_starting_balance(p_account_id);
  END IF;

  -- Process all movements chronologically that have a balance_after_movement
  -- For invoices, use payment_date timestamp
  FOR v_movement IN (
    SELECT 
      'invoice' as source_type,
      id,
      payment_date as movement_date,
      total_amount as amount,
      created_at
    FROM invoices
    WHERE bank_account_id = p_account_id 
      AND balance_after_movement IS NOT NULL
      AND payment_date IS NOT NULL
      AND (p_from_date IS NULL OR payment_date >= p_from_date)
      AND invoice_status = 'paid'
    UNION ALL
    SELECT 
      'expense' as source_type,
      id,
      expense_date as movement_date,
      -expense_total as amount,
      created_at
    FROM expenses
    WHERE bank_account_id = p_account_id 
      AND balance_after_movement IS NOT NULL
      AND (p_from_date IS NULL OR expense_date >= p_from_date)
    UNION ALL
    SELECT 
      'income' as source_type,
      id,
      income_date as movement_date,
      income_amount as amount,
      created_at
    FROM incomes
    WHERE bank_account_id = p_account_id 
      AND balance_after_movement IS NOT NULL
      AND (p_from_date IS NULL OR income_date >= p_from_date)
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
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Update handle_movement_insert function to use timestamptz
CREATE OR REPLACE FUNCTION handle_movement_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
BEGIN
  -- Extract account_id, date, and amount based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;
    v_amount := NEW.total_amount;
    
    -- Only process paid invoices with a payment_date
    IF NEW.invoice_status != 'paid' OR NEW.payment_date IS NULL THEN
      RETURN NEW;
    END IF;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.expense_date;
    v_amount := -NEW.expense_total;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.income_date;
    v_amount := NEW.income_amount;
  END IF;

  -- Skip if no bank account assigned
  IF v_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Find the most recent balance before this movement (using payment_date for invoices)
  SELECT balance_after_movement INTO v_previous_balance
  FROM (
    SELECT balance_after_movement, payment_date as movement_date, created_at
    FROM invoices
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND payment_date IS NOT NULL
      AND (payment_date < v_movement_date OR (payment_date = v_movement_date AND created_at < NEW.created_at))
      AND invoice_status = 'paid'
    UNION ALL
    SELECT balance_after_movement, expense_date as movement_date, created_at
    FROM expenses
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (expense_date < v_movement_date OR (expense_date = v_movement_date AND created_at < NEW.created_at))
    UNION ALL
    SELECT balance_after_movement, income_date as movement_date, created_at
    FROM incomes
    WHERE bank_account_id = v_account_id 
      AND balance_after_movement IS NOT NULL
      AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
  ) movements
  ORDER BY movement_date DESC, created_at DESC
  LIMIT 1;

  -- If no previous balance found, use account's initial balance
  IF v_previous_balance IS NULL THEN
    v_previous_balance := get_account_starting_balance(v_account_id);
  END IF;

  -- Calculate new balance
  v_new_balance := v_previous_balance + v_amount;

  -- Set the balance on the new record
  IF TG_TABLE_NAME = 'invoices' THEN
    NEW.balance_after_movement := v_new_balance;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    NEW.balance_after_movement := v_new_balance;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    NEW.balance_after_movement := v_new_balance;
  END IF;

  -- Recalculate balances for all subsequent movements
  PERFORM recalculate_account_balances(v_account_id, v_movement_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update handle_movement_update function to use timestamptz
CREATE OR REPLACE FUNCTION handle_movement_update()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_old_account_id text;
  v_recalc_date timestamptz;
  v_old_date timestamptz;
BEGIN
  -- Extract account IDs and dates based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;
    -- Use payment_date for invoices
    v_recalc_date := LEAST(COALESCE(OLD.payment_date, OLD.invoice_date::timestamptz), COALESCE(NEW.payment_date, NEW.invoice_date::timestamptz));
    v_old_date := OLD.payment_date;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;
    v_recalc_date := LEAST(OLD.expense_date, NEW.expense_date);
    v_old_date := OLD.expense_date;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_old_account_id := OLD.bank_account_id;
    v_recalc_date := LEAST(OLD.income_date, NEW.income_date);
    v_old_date := OLD.income_date;
  END IF;

  -- If bank account changed, recalculate both accounts
  IF v_old_account_id IS NOT NULL AND v_old_account_id != v_account_id THEN
    -- Clear balance from old account and recalculate
    IF TG_TABLE_NAME = 'invoices' THEN
      OLD.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'expenses' THEN
      OLD.balance_after_movement := NULL;
    ELSIF TG_TABLE_NAME = 'incomes' THEN
      OLD.balance_after_movement := NULL;
    END IF;
    
    PERFORM recalculate_account_balances(v_old_account_id, v_old_date);
  END IF;

  -- Recalculate the current/new account
  IF v_account_id IS NOT NULL THEN
    PERFORM recalculate_account_balances(v_account_id, v_recalc_date);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update handle_movement_delete function to use timestamptz
CREATE OR REPLACE FUNCTION handle_movement_delete()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
BEGIN
  -- Extract account_id and date based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.payment_date;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.expense_date;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := OLD.bank_account_id;
    v_movement_date := OLD.income_date;
  END IF;

  -- Recalculate balances for remaining movements
  IF v_account_id IS NOT NULL THEN
    PERFORM recalculate_account_balances(v_account_id, v_movement_date);
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Recreate all triggers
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

-- Update function comments
COMMENT ON FUNCTION recalculate_account_balances IS 
  'Recalculates balance_after_movement for all movements in an account from a given timestamp forward. Uses payment_date timestamps for invoices instead of invoice_date.';

COMMENT ON FUNCTION handle_movement_insert IS 
  'Trigger function that calculates balance for newly inserted movements. Uses payment_date timestamps for invoices.';

COMMENT ON FUNCTION handle_movement_update IS 
  'Trigger function that recalculates balances when movements are updated. Watches for payment_date timestamp changes on invoices.';

COMMENT ON FUNCTION handle_movement_delete IS 
  'Trigger function that recalculates balances when movements are deleted. Uses payment_date timestamps for invoices.';
