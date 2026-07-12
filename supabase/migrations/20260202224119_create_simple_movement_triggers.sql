/*
  # Create Simple Movement Triggers

  1. New Trigger Functions
    - Invoice INSERT: Add invoice amount to account balance (if paid)
    - Invoice UPDATE: Handle status changes and amount changes
    - Invoice DELETE: Subtract invoice amount from account balance (if was paid)
    - Expense INSERT: Subtract expense amount from account balance
    - Expense UPDATE: Adjust by difference if amount or account changes
    - Expense DELETE: Add expense amount back to account balance
    - Income INSERT: Add income amount to account balance
    - Income UPDATE: Adjust by difference if amount or account changes
    - Income DELETE: Subtract income amount from account balance

  2. Key Features
    - Simple addition/subtraction - no complex recalculation
    - Backdated movements work perfectly (just adjust current balance)
    - Row-level locking prevents concurrent corruption
    - Sets balance_after_movement as a snapshot of current balance
    - Date order doesn't matter - each movement just adjusts balance once

  3. Purpose
    - Replace complex chronological system with simple, stable tracking
    - Handle all edge cases: backdating, account transfers, amount changes
    - Provide predictable, easy-to-understand balance management
*/

-- ============================================================================
-- INVOICE TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_invoice_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  -- Only process if invoice is paid and has a bank account
  IF NEW.invoice_status = 'paid' AND NEW.bank_account_id IS NOT NULL THEN
    -- Adjust balance by adding invoice amount
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      NEW.total_amount,
      NEW.invoice_id,
      COALESCE(NEW.payment_date, NEW.created_at),
      'invoices'
    );
    
    -- Set balance_after_movement as snapshot
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_insert
  BEFORE INSERT ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_insert();

-- Invoice UPDATE trigger
CREATE OR REPLACE FUNCTION handle_invoice_update()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
  v_was_paid boolean;
  v_is_paid boolean;
  v_account_changed boolean;
  v_amount_changed boolean;
BEGIN
  v_was_paid := (OLD.invoice_status = 'paid');
  v_is_paid := (NEW.invoice_status = 'paid');
  v_account_changed := (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id);
  v_amount_changed := (OLD.total_amount != NEW.total_amount);
  
  -- Case 1: Invoice becoming paid
  IF NOT v_was_paid AND v_is_paid AND NEW.bank_account_id IS NOT NULL THEN
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      NEW.total_amount,
      NEW.invoice_id,
      COALESCE(NEW.payment_date, NEW.updated_at),
      'invoices'
    );
    NEW.balance_after_movement := v_new_balance;
    
  -- Case 2: Invoice becoming unpaid
  ELSIF v_was_paid AND NOT v_is_paid AND OLD.bank_account_id IS NOT NULL THEN
    v_new_balance := adjust_account_balance(
      OLD.bank_account_id,
      -OLD.total_amount,
      NULL,
      NULL,
      NULL
    );
    NEW.balance_after_movement := NULL;
    
  -- Case 3: Paid invoice changing account
  ELSIF v_is_paid AND v_account_changed THEN
    -- Remove from old account
    IF OLD.bank_account_id IS NOT NULL THEN
      PERFORM adjust_account_balance(OLD.bank_account_id, -OLD.total_amount, NULL, NULL, NULL);
    END IF;
    -- Add to new account
    IF NEW.bank_account_id IS NOT NULL THEN
      v_new_balance := adjust_account_balance(
        NEW.bank_account_id,
        NEW.total_amount,
        NEW.invoice_id,
        COALESCE(NEW.payment_date, NEW.updated_at),
        'invoices'
      );
      NEW.balance_after_movement := v_new_balance;
    ELSE
      NEW.balance_after_movement := NULL;
    END IF;
    
  -- Case 4: Paid invoice changing amount
  ELSIF v_is_paid AND v_amount_changed AND NEW.bank_account_id IS NOT NULL THEN
    -- Adjust by the difference
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      NEW.total_amount - OLD.total_amount,
      NEW.invoice_id,
      COALESCE(NEW.payment_date, NEW.updated_at),
      'invoices'
    );
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_update
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_update();

-- Invoice DELETE trigger
CREATE OR REPLACE FUNCTION handle_invoice_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- If invoice was paid, reverse its effect on balance
  IF OLD.invoice_status = 'paid' AND OLD.bank_account_id IS NOT NULL THEN
    PERFORM adjust_account_balance(
      OLD.bank_account_id,
      -OLD.total_amount,
      NULL,
      NULL,
      NULL
    );
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_delete
  AFTER DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION handle_invoice_delete();

-- ============================================================================
-- EXPENSE TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_expense_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  -- Only process if expense has a bank account
  IF NEW.bank_account_id IS NOT NULL THEN
    -- Adjust balance by subtracting expense amount
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      -NEW.expense_total,
      NEW.expense_id,
      COALESCE(NEW.expense_date, NEW.created_at),
      'expenses'
    );
    
    -- Set balance_after_movement as snapshot
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_insert
  BEFORE INSERT ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_insert();

-- Expense UPDATE trigger
CREATE OR REPLACE FUNCTION handle_expense_update()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
  v_account_changed boolean;
  v_amount_changed boolean;
BEGIN
  v_account_changed := (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id);
  v_amount_changed := (OLD.expense_total != NEW.expense_total);
  
  -- Case 1: Account changed
  IF v_account_changed THEN
    -- Add back to old account
    IF OLD.bank_account_id IS NOT NULL THEN
      PERFORM adjust_account_balance(OLD.bank_account_id, OLD.expense_total, NULL, NULL, NULL);
    END IF;
    -- Subtract from new account
    IF NEW.bank_account_id IS NOT NULL THEN
      v_new_balance := adjust_account_balance(
        NEW.bank_account_id,
        -NEW.expense_total,
        NEW.expense_id,
        COALESCE(NEW.expense_date, NEW.updated_at),
        'expenses'
      );
      NEW.balance_after_movement := v_new_balance;
    ELSE
      NEW.balance_after_movement := NULL;
    END IF;
    
  -- Case 2: Amount changed
  ELSIF v_amount_changed AND NEW.bank_account_id IS NOT NULL THEN
    -- Adjust by the difference (note: both are negative, so new - old works)
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      -(NEW.expense_total - OLD.expense_total),
      NEW.expense_id,
      COALESCE(NEW.expense_date, NEW.updated_at),
      'expenses'
    );
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_update
  BEFORE UPDATE ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_update();

-- Expense DELETE trigger
CREATE OR REPLACE FUNCTION handle_expense_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Add expense amount back to balance
  IF OLD.bank_account_id IS NOT NULL THEN
    PERFORM adjust_account_balance(
      OLD.bank_account_id,
      OLD.expense_total,
      NULL,
      NULL,
      NULL
    );
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_delete
  AFTER DELETE ON expenses
  FOR EACH ROW
  EXECUTE FUNCTION handle_expense_delete();

-- ============================================================================
-- INCOME TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_income_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  -- Only process if income has a bank account
  IF NEW.bank_account_id IS NOT NULL THEN
    -- Adjust balance by adding income amount
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      NEW.income_amount,
      NEW.income_id,
      COALESCE(NEW.income_date, NEW.created_at),
      'incomes'
    );
    
    -- Set balance_after_movement as snapshot
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_income_insert
  BEFORE INSERT ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_insert();

-- Income UPDATE trigger
CREATE OR REPLACE FUNCTION handle_income_update()
RETURNS TRIGGER AS $$
DECLARE
  v_new_balance numeric;
  v_account_changed boolean;
  v_amount_changed boolean;
BEGIN
  v_account_changed := (OLD.bank_account_id IS DISTINCT FROM NEW.bank_account_id);
  v_amount_changed := (OLD.income_amount != NEW.income_amount);
  
  -- Case 1: Account changed
  IF v_account_changed THEN
    -- Remove from old account
    IF OLD.bank_account_id IS NOT NULL THEN
      PERFORM adjust_account_balance(OLD.bank_account_id, -OLD.income_amount, NULL, NULL, NULL);
    END IF;
    -- Add to new account
    IF NEW.bank_account_id IS NOT NULL THEN
      v_new_balance := adjust_account_balance(
        NEW.bank_account_id,
        NEW.income_amount,
        NEW.income_id,
        COALESCE(NEW.income_date, NEW.updated_at),
        'incomes'
      );
      NEW.balance_after_movement := v_new_balance;
    ELSE
      NEW.balance_after_movement := NULL;
    END IF;
    
  -- Case 2: Amount changed
  ELSIF v_amount_changed AND NEW.bank_account_id IS NOT NULL THEN
    -- Adjust by the difference
    v_new_balance := adjust_account_balance(
      NEW.bank_account_id,
      NEW.income_amount - OLD.income_amount,
      NEW.income_id,
      COALESCE(NEW.income_date, NEW.updated_at),
      'incomes'
    );
    NEW.balance_after_movement := v_new_balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_income_update
  BEFORE UPDATE ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_update();

-- Income DELETE trigger
CREATE OR REPLACE FUNCTION handle_income_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Remove income amount from balance
  IF OLD.bank_account_id IS NOT NULL THEN
    PERFORM adjust_account_balance(
      OLD.bank_account_id,
      -OLD.income_amount,
      NULL,
      NULL,
      NULL
    );
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_income_delete
  AFTER DELETE ON incomes
  FOR EACH ROW
  EXECUTE FUNCTION handle_income_delete();

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Created all new simple movement triggers';
  RAISE NOTICE 'Balance tracking is now stable and handles backdated movements correctly';
END $$;
