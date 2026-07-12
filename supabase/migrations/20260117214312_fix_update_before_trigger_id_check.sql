/*
  # Fix UPDATE BEFORE Trigger ID Field Access
  
  ## Problem
  - Trigger tries to access NEW.invoice_id when table is expenses
  - Need to only exclude the specific ID when on that table
  
  ## Solution
  - Separate the UNION queries so each only checks its own table ID
  - Only exclude the current record's ID when querying the same table type
*/

CREATE OR REPLACE FUNCTION handle_movement_update_before()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id text;
  v_movement_date timestamptz;
  v_amount numeric(15,2);
  v_previous_balance numeric(15,2);
  v_new_balance numeric(15,2);
  v_is_reconciliation_adjustment boolean;
  v_current_id bigint;
BEGIN
  -- Check if this is a reconciliation adjustment
  IF TG_TABLE_NAME = 'expenses' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_is_reconciliation_adjustment := COALESCE(NEW.is_reconciliation_adjustment, false);
  ELSE
    v_is_reconciliation_adjustment := false;
  END IF;

  -- If this is a reconciliation adjustment, clear its balance
  IF v_is_reconciliation_adjustment THEN
    NEW.balance_after_movement := NULL;
    RETURN NEW;
  END IF;

  -- Extract account_id, date, amount, and current record ID based on table
  IF TG_TABLE_NAME = 'invoices' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.payment_date;
    v_amount := NEW.total_amount;
    v_current_id := NEW.invoice_id;
    
    -- Only process paid invoices with a payment_date
    IF NEW.invoice_status != 'paid' OR NEW.payment_date IS NULL THEN
      NEW.balance_after_movement := NULL;
      RETURN NEW;
    END IF;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.expense_date;
    v_amount := -NEW.expense_total;
    v_current_id := NEW.expense_id;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
    v_account_id := NEW.bank_account_id;
    v_movement_date := NEW.income_date;
    v_amount := NEW.income_amount;
    v_current_id := NEW.income_id;
  END IF;

  -- Skip if no bank account assigned
  IF v_account_id IS NULL THEN
    NEW.balance_after_movement := NULL;
    RETURN NEW;
  END IF;

  -- Find the most recent balance before this movement (excluding this record itself)
  -- Build query dynamically based on which table we're on
  IF TG_TABLE_NAME = 'invoices' THEN
    SELECT balance_after_movement INTO v_previous_balance
    FROM (
      SELECT balance_after_movement, payment_date as movement_date, created_at
      FROM invoices
      WHERE bank_account_id = v_account_id 
        AND balance_after_movement IS NOT NULL
        AND payment_date IS NOT NULL
        AND (payment_date < v_movement_date OR (payment_date = v_movement_date AND created_at < NEW.created_at))
        AND invoice_status = 'paid'
        AND invoice_id != v_current_id
      UNION ALL
      SELECT balance_after_movement, expense_date as movement_date, created_at
      FROM expenses
      WHERE bank_account_id = v_account_id 
        AND balance_after_movement IS NOT NULL
        AND (expense_date < v_movement_date OR (expense_date = v_movement_date AND created_at < NEW.created_at))
        AND COALESCE(is_reconciliation_adjustment, false) = false
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = v_account_id 
        AND balance_after_movement IS NOT NULL
        AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
        AND COALESCE(is_reconciliation_adjustment, false) = false
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;
  ELSIF TG_TABLE_NAME = 'expenses' THEN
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
        AND COALESCE(is_reconciliation_adjustment, false) = false
        AND expense_id != v_current_id
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = v_account_id 
        AND balance_after_movement IS NOT NULL
        AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
        AND COALESCE(is_reconciliation_adjustment, false) = false
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;
  ELSIF TG_TABLE_NAME = 'incomes' THEN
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
        AND COALESCE(is_reconciliation_adjustment, false) = false
      UNION ALL
      SELECT balance_after_movement, income_date as movement_date, created_at
      FROM incomes
      WHERE bank_account_id = v_account_id 
        AND balance_after_movement IS NOT NULL
        AND (income_date < v_movement_date OR (income_date = v_movement_date AND created_at < NEW.created_at))
        AND COALESCE(is_reconciliation_adjustment, false) = false
        AND income_id != v_current_id
    ) movements
    ORDER BY movement_date DESC, created_at DESC
    LIMIT 1;
  END IF;

  -- If no previous balance found, use account's initial balance
  IF v_previous_balance IS NULL THEN
    v_previous_balance := get_account_starting_balance(v_account_id);
  END IF;

  -- Calculate new balance
  v_new_balance := v_previous_balance + v_amount;

  -- Set the balance on the updated record
  NEW.balance_after_movement := v_new_balance;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION handle_movement_update_before IS 
  'BEFORE UPDATE trigger function that recalculates and sets balance_after_movement on the edited record';
