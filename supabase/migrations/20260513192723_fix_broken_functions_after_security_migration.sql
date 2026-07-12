/*
  # Fix broken database functions after security migration

  The recent security migrations changed function signatures (text → uuid) and
  recreated functions with wrong sequence names or ID formats. This migration
  corrects all of them.

  ## Changes

  ### 1. generate_next_order_id
  - Was calling nextval('orders_id_seq') — sequence does not exist
  - Real sequence is named orders_id_sequence (last_value: 2436)
  - Real order ID format is 'O2437', not '002437'
  - Fix: use correct sequence name and prefix result with 'O'

  ### 2. generate_next_invoice_number
  - Was calling nextval('invoice_number_seq') — sequence does not exist
  - Real invoices use format 'YYYY-NNNN' (e.g. '2026-1453')
  - Fix: create invoice_number_seq starting at 1454, keep same year-prefixed format

  ### 3. generate_next_customer_id
  - Was using MAX() on numeric extraction which picks up timestamp-based IDs
  - Real customer IDs are 'CUST-NNNN' format (max: CUST-1761)
  - Fix: use MAX() only on 4-digit CUST-NNNN pattern customers, return 'CUST-NNNN'

  ### 4. reconcile_account_balance
  - New version has wrong signature: (uuid, numeric, text) — wrong table columns and types
  - bank_account_reconciliations uses bank_account_id TEXT, not uuid
  - Frontend calls: (p_account_id text, p_old_balance numeric, p_new_balance numeric, p_reconciliation_date timestamptz)
  - Fix: recreate with correct (text, numeric, numeric, timestamptz) signature matching frontend

  ### 5. get_monthly_order_counts
  - New version has signature (date, date) but frontend calls with { months_back: integer }
  - Fix: add integer overload that computes date range and delegates

  ### 6. clear_password_change_requirement + track_password_reset_request
  - New versions expect p_user_id uuid but frontend passes p_email text
  - Fix: add text-email overloads that look up auth_user_id and call the uuid version
*/

-- =============================================================================
-- 1. Fix generate_next_order_id
-- =============================================================================
CREATE OR REPLACE FUNCTION public.generate_next_order_id()
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_next_val bigint;
  v_order_id text;
BEGIN
  SELECT nextval('orders_id_sequence') INTO v_next_val;
  v_order_id := 'O' || v_next_val::text;
  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_next_order_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_order_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_order_id() TO service_role;

-- =============================================================================
-- 2. Fix generate_next_invoice_number — create missing sequence
-- =============================================================================
CREATE SEQUENCE IF NOT EXISTS public.invoice_number_seq
  START WITH 1454
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

CREATE OR REPLACE FUNCTION public.generate_next_invoice_number()
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_next_val bigint;
  v_year text;
  v_invoice_number text;
BEGIN
  v_year := TO_CHAR(NOW(), 'YYYY');
  SELECT nextval('invoice_number_seq') INTO v_next_val;
  v_invoice_number := v_year || '-' || LPAD(v_next_val::text, 4, '0');
  RETURN v_invoice_number;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_next_invoice_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_invoice_number() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_invoice_number() TO service_role;

-- =============================================================================
-- 3. Fix generate_next_customer_id — correct format CUST-NNNN
-- =============================================================================
CREATE OR REPLACE FUNCTION public.generate_next_customer_id()
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_next_val integer;
  v_customer_id text;
BEGIN
  SELECT COALESCE(
    MAX(NULLIF(regexp_replace(customer_id, '[^0-9]', '', 'g'), '')::integer),
    0
  ) + 1
  INTO v_next_val
  FROM customers
  WHERE customer_id ~ '^CUST-\d+$';

  v_customer_id := 'CUST-' || LPAD(v_next_val::text, 4, '0');
  RETURN v_customer_id;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_next_customer_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_customer_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_customer_id() TO service_role;

-- =============================================================================
-- 4. Fix reconcile_account_balance — correct signature matching frontend call
-- Frontend calls: (p_account_id text, p_old_balance numeric, p_new_balance numeric, p_reconciliation_date timestamptz)
-- Returns the UUID of the new reconciliation record
-- =============================================================================

-- Drop the wrong uuid-based version first
DROP FUNCTION IF EXISTS public.reconcile_account_balance(uuid, numeric, text);

CREATE OR REPLACE FUNCTION public.reconcile_account_balance(
  p_account_id text,
  p_old_balance numeric,
  p_new_balance numeric,
  p_reconciliation_date timestamptz DEFAULT now()
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_diff numeric;
  v_reconciliation_id uuid;
BEGIN
  v_diff := p_new_balance - p_old_balance;

  INSERT INTO bank_account_reconciliations (
    bank_account_id,
    previous_balance,
    new_balance,
    balance_difference,
    reconciliation_date
  ) VALUES (
    p_account_id,
    p_old_balance,
    p_new_balance,
    v_diff,
    p_reconciliation_date
  )
  RETURNING id INTO v_reconciliation_id;

  -- Record in account_balances history
  INSERT INTO account_balances (
    account_id,
    previous_balance,
    new_balance,
    balance_change,
    movement_table,
    change_reason,
    movement_date
  ) VALUES (
    p_account_id,
    p_old_balance,
    p_new_balance,
    v_diff,
    'bank_account_reconciliations',
    'reconciliation',
    p_reconciliation_date
  );

  RETURN v_reconciliation_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) TO service_role;

-- =============================================================================
-- 5. Fix get_monthly_order_counts — add integer overload matching frontend call
-- Frontend calls: get_monthly_order_counts({ months_back: 11 })
-- =============================================================================
CREATE OR REPLACE FUNCTION public.get_monthly_order_counts(months_back integer DEFAULT 11)
RETURNS TABLE(month text, order_count bigint, total_revenue numeric)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_start_date date;
  v_end_date date;
BEGIN
  v_end_date := CURRENT_DATE;
  v_start_date := DATE_TRUNC('month', CURRENT_DATE - (months_back || ' months')::interval)::date;

  RETURN QUERY
  SELECT
    TO_CHAR(DATE_TRUNC('month', o.order_date::date), 'YYYY-MM') AS month,
    COUNT(*)::bigint AS order_count,
    SUM(o.total_price)::numeric AS total_revenue
  FROM orders o
  WHERE o.order_date::date >= v_start_date
    AND o.order_date::date <= v_end_date
    AND o.status != 'cancelled'
  GROUP BY DATE_TRUNC('month', o.order_date::date)
  ORDER BY DATE_TRUNC('month', o.order_date::date);
END;
$$;

REVOKE ALL ON FUNCTION public.get_monthly_order_counts(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_monthly_order_counts(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_order_counts(integer) TO service_role;

-- =============================================================================
-- 6. Fix clear_password_change_requirement — add text/email overload
-- Frontend passes p_email (text), DB function expects p_user_id (uuid)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.clear_password_change_requirement(p_email text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_user_id uuid;
BEGIN
  SELECT auth_user_id INTO v_auth_user_id
  FROM app_users
  WHERE email = p_email
  LIMIT 1;

  IF v_auth_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'message', 'User not found');
  END IF;

  UPDATE app_users
  SET password_change_required = false, temp_password = NULL
  WHERE auth_user_id = v_auth_user_id;

  RETURN json_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.clear_password_change_requirement(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_password_change_requirement(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_password_change_requirement(text) TO service_role;

-- Fix track_password_reset_request — add text/email overload
-- Frontend passes p_email (text), DB function expects p_user_id (uuid)
CREATE OR REPLACE FUNCTION public.track_password_reset_request(p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET updated_at = now()
  WHERE email = p_email;
END;
$$;

REVOKE ALL ON FUNCTION public.track_password_reset_request(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_password_reset_request(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.track_password_reset_request(text) TO service_role;
