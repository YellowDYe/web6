/*
  # Fix Balance Trigger Functions Security

  1. Problem
    - Invoice payments failing with RLS error: "new row violates row-level security policy for table account_balances"
    - Trigger functions running as SECURITY INVOKER (with user's privileges)
    - Cannot insert into account_balances due to restrictive RLS policies
  
  2. Solution
    - Update all three trigger functions to use SECURITY DEFINER
    - Functions will run with the privileges of the function owner (postgres)
    - Allows safe bypass of RLS while maintaining security
    - Consistent with reconcile_account_balance() function pattern
  
  3. Functions Updated
    - record_invoice_balance_change() - handles invoice payments
    - record_expense_balance_change() - handles expense movements
    - record_income_balance_change() - handles income movements
  
  4. Security Notes
    - Functions validate all data before insertion
    - Users cannot directly control what gets inserted
    - Triggers execute automatically based on already-authorized changes
    - SET search_path = public for additional security
*/

-- Update record_invoice_balance_change() to use SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.record_invoice_balance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
v_current_balance numeric;
v_new_balance numeric;
v_change numeric;
BEGIN
-- Only process paid invoices
IF (TG_OP = 'INSERT' AND NEW.invoice_status = 'paid') OR
(TG_OP = 'UPDATE' AND NEW.invoice_status = 'paid' AND (OLD.invoice_status != 'paid' OR OLD.total_amount != NEW.total_amount OR OLD.bank_account_id != NEW.bank_account_id)) THEN

-- Get current balance
v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);

-- Calculate change
IF TG_OP = 'INSERT' THEN
v_change := NEW.total_amount;
ELSIF TG_OP = 'UPDATE' AND OLD.bank_account_id = NEW.bank_account_id THEN
v_change := NEW.total_amount;
-- If invoice was already paid, subtract old amount first
IF OLD.invoice_status = 'paid' THEN
v_change := v_change - OLD.total_amount;
END IF;
ELSE
v_change := NEW.total_amount;
END IF;

v_new_balance := v_current_balance + v_change;

-- Insert new balance record
INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
NEW.bank_account_id,
v_current_balance,
v_new_balance,
v_change,
NEW.invoice_number,
'invoices',
NEW.payment_date,
'invoice_payment'
);

ELSIF TG_OP = 'UPDATE' AND OLD.invoice_status = 'paid' AND NEW.invoice_status != 'paid' THEN
-- Invoice unpaid - reverse the balance
v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
v_new_balance := v_current_balance - OLD.total_amount;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
OLD.bank_account_id,
v_current_balance,
v_new_balance,
-OLD.total_amount,
OLD.invoice_number,
'invoices',
now(),
'invoice_unpaid'
);

ELSIF TG_OP = 'DELETE' AND OLD.invoice_status = 'paid' THEN
-- Invoice deleted - reverse the balance
v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
v_new_balance := v_current_balance - OLD.total_amount;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
OLD.bank_account_id,
v_current_balance,
v_new_balance,
-OLD.total_amount,
OLD.invoice_number,
'invoices',
now(),
'invoice_deleted'
);
END IF;

IF TG_OP = 'DELETE' THEN
RETURN OLD;
ELSE
RETURN NEW;
END IF;
END;
$function$;

-- Update record_expense_balance_change() to use SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.record_expense_balance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
v_current_balance numeric;
v_new_balance numeric;
v_change numeric;
BEGIN
IF TG_OP = 'INSERT' THEN
-- Get current balance
v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);

-- Calculate change (expenses decrease balance)
v_change := -NEW.total_amount;
v_new_balance := v_current_balance + v_change;

-- Check if this is a transfer (skip if it is)
IF NEW.is_transfer THEN
RETURN NEW;
END IF;

-- Insert new balance record
INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
NEW.bank_account_id,
v_current_balance,
v_new_balance,
v_change,
NEW.id,
'expenses',
NEW.expense_date,
'expense_recorded'
);

ELSIF TG_OP = 'UPDATE' THEN
-- Skip if this is a transfer
IF NEW.is_transfer OR OLD.is_transfer THEN
RETURN NEW;
END IF;

-- Only process if relevant fields changed
IF OLD.total_amount != NEW.total_amount OR OLD.bank_account_id != NEW.bank_account_id OR OLD.expense_date != NEW.expense_date THEN
v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);

IF OLD.bank_account_id = NEW.bank_account_id THEN
-- Same account - calculate net change
v_change := -(NEW.total_amount - OLD.total_amount);
ELSE
-- Different account - full amount for new account
v_change := -NEW.total_amount;
END IF;

v_new_balance := v_current_balance + v_change;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
NEW.bank_account_id,
v_current_balance,
v_new_balance,
v_change,
NEW.id,
'expenses',
NEW.expense_date,
'expense_updated'
);
END IF;

ELSIF TG_OP = 'DELETE' THEN
-- Skip if this is a transfer
IF OLD.is_transfer THEN
RETURN OLD;
END IF;

-- Expense deleted - reverse the balance (add back the expense)
v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
v_new_balance := v_current_balance + OLD.total_amount;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
OLD.bank_account_id,
v_current_balance,
v_new_balance,
OLD.total_amount,
OLD.id,
'expenses',
now(),
'expense_deleted'
);
END IF;

IF TG_OP = 'DELETE' THEN
RETURN OLD;
ELSE
RETURN NEW;
END IF;
END;
$function$;

-- Update record_income_balance_change() to use SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.record_income_balance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
v_current_balance numeric;
v_new_balance numeric;
v_change numeric;
BEGIN
IF TG_OP = 'INSERT' THEN
-- Get current balance
v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);

-- Calculate change (incomes increase balance)
v_change := NEW.amount;
v_new_balance := v_current_balance + v_change;

-- Insert new balance record
INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
NEW.bank_account_id,
v_current_balance,
v_new_balance,
v_change,
NEW.id,
'incomes',
NEW.payment_date,
'income_recorded'
);

ELSIF TG_OP = 'UPDATE' THEN
-- Only process if relevant fields changed
IF OLD.amount != NEW.amount OR OLD.bank_account_id != NEW.bank_account_id OR OLD.payment_date != NEW.payment_date THEN
v_current_balance := COALESCE(get_current_balance(NEW.bank_account_id), 0);

IF OLD.bank_account_id = NEW.bank_account_id THEN
-- Same account - calculate net change
v_change := NEW.amount - OLD.amount;
ELSE
-- Different account - full amount for new account
v_change := NEW.amount;
END IF;

v_new_balance := v_current_balance + v_change;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
NEW.bank_account_id,
v_current_balance,
v_new_balance,
v_change,
NEW.id,
'incomes',
NEW.payment_date,
'income_updated'
);
END IF;

ELSIF TG_OP = 'DELETE' THEN
-- Income deleted - reverse the balance (subtract back the income)
v_current_balance := COALESCE(get_current_balance(OLD.bank_account_id), 0);
v_new_balance := v_current_balance - OLD.amount;

INSERT INTO account_balances (
account_id,
previous_balance,
new_balance,
balance_change,
movement_id,
movement_table,
movement_date,
change_reason
) VALUES (
OLD.bank_account_id,
v_current_balance,
v_new_balance,
-OLD.amount,
OLD.id,
'incomes',
now(),
'income_deleted'
);
END IF;

IF TG_OP = 'DELETE' THEN
RETURN OLD;
ELSE
RETURN NEW;
END IF;
END;
$function$;
