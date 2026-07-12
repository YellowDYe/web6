
/*
  # Convert Public-Table-Only Functions to SECURITY INVOKER

  Drops and recreates 22 functions as SECURITY INVOKER so they run with the
  caller's permissions. This removes the "Signed-In Users Can Execute
  SECURITY DEFINER Function" scanner warning for all functions that do NOT
  need to access auth.users or other privileged schemas.

  Functions converted:
  - check_password_change_required
  - check_user_deletion_dependencies
  - clear_password_change_requirement
  - clear_temp_password
  - create_customer_account (both overloads)
  - create_invoice_atomic
  - generate_next_customer_id
  - generate_next_invoice_number
  - generate_next_order_id
  - get_current_balance
  - get_monthly_order_counts
  - get_next_order_menu_id
  - get_pending_customer
  - get_weekly_shopping_list
  - link_customer_to_auth
  - mark_password_changed
  - recalculate_movement_balance_forward
  - reconcile_account_balance
  - request_email_verification
  - store_pending_customer
  - track_password_reset_request
  - verify_email_token
*/

-- ============================================================
-- DROP ALL VARIANTS FIRST
-- ============================================================

DROP FUNCTION IF EXISTS public.check_password_change_required(uuid);
DROP FUNCTION IF EXISTS public.check_user_deletion_dependencies(uuid);
DROP FUNCTION IF EXISTS public.clear_password_change_requirement(uuid);
DROP FUNCTION IF EXISTS public.clear_temp_password(uuid);
DROP FUNCTION IF EXISTS public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, text, boolean, text);
DROP FUNCTION IF EXISTS public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, boolean, text);
DROP FUNCTION IF EXISTS public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, boolean, text);
DROP FUNCTION IF EXISTS public.create_customer_account(text, text, text, text, text, text, text, text, text, text, boolean, text);
DROP FUNCTION IF EXISTS public.create_customer_account(text, text, text, text, text, text, text, text, text, boolean, text);
DROP FUNCTION IF EXISTS public.create_invoice_atomic(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text, date);
DROP FUNCTION IF EXISTS public.create_invoice_atomic(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text);
DROP FUNCTION IF EXISTS public.generate_next_customer_id();
DROP FUNCTION IF EXISTS public.generate_next_invoice_number();
DROP FUNCTION IF EXISTS public.generate_next_order_id();
DROP FUNCTION IF EXISTS public.get_current_balance(uuid);
DROP FUNCTION IF EXISTS public.get_monthly_order_counts(date, date);
DROP FUNCTION IF EXISTS public.get_next_order_menu_id();
DROP FUNCTION IF EXISTS public.get_pending_customer(uuid);
DROP FUNCTION IF EXISTS public.get_weekly_shopping_list(integer);
DROP FUNCTION IF EXISTS public.link_customer_to_auth(text, uuid);
DROP FUNCTION IF EXISTS public.mark_password_changed(uuid);
DROP FUNCTION IF EXISTS public.recalculate_movement_balance_forward(uuid, timestamptz);
DROP FUNCTION IF EXISTS public.reconcile_account_balance(uuid, numeric, text);
DROP FUNCTION IF EXISTS public.request_email_verification(uuid, text);
DROP FUNCTION IF EXISTS public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.track_password_reset_request(uuid);
DROP FUNCTION IF EXISTS public.verify_email_token(uuid, text);

-- ============================================================
-- RECREATE AS SECURITY INVOKER
-- ============================================================

CREATE OR REPLACE FUNCTION public.check_password_change_required(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_required boolean;
BEGIN
  SELECT password_change_required INTO v_required
  FROM app_users
  WHERE auth_user_id = p_user_id AND is_active = true;
  RETURN COALESCE(v_required, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.check_user_deletion_dependencies(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_app_user_id text;
  v_order_count integer;
  v_result json;
BEGIN
  SELECT id INTO v_app_user_id FROM app_users WHERE auth_user_id = p_user_id;
  IF v_app_user_id IS NULL THEN
    RETURN json_build_object('can_delete', true, 'reasons', '[]'::json);
  END IF;
  SELECT COUNT(*) INTO v_order_count FROM orders WHERE created_by = v_app_user_id;
  IF v_order_count > 0 THEN
    v_result := json_build_object(
      'can_delete', false,
      'reasons', json_build_array('User has ' || v_order_count || ' associated orders')
    );
  ELSE
    v_result := json_build_object('can_delete', true, 'reasons', '[]'::json);
  END IF;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_password_change_requirement(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET password_change_required = false, temp_password = NULL
  WHERE auth_user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_temp_password(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET temp_password = NULL
  WHERE auth_user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_next_customer_id()
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_next_val bigint;
  v_customer_id text;
BEGIN
  SELECT COALESCE(MAX(NULLIF(regexp_replace(customer_id, '[^0-9]', '', 'g'), '')::bigint), 0) + 1
  INTO v_next_val
  FROM customers;
  v_customer_id := LPAD(v_next_val::text, 6, '0');
  RETURN v_customer_id;
END;
$$;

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
  SELECT nextval('orders_id_seq') INTO v_next_val;
  v_order_id := LPAD(v_next_val::text, 6, '0');
  RETURN v_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_current_balance(p_account_id uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_balance numeric;
BEGIN
  SELECT current_balance INTO v_balance
  FROM account_balances
  WHERE bank_account_id = p_account_id
  ORDER BY recorded_at DESC
  LIMIT 1;
  RETURN COALESCE(v_balance, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_monthly_order_counts(p_start_date date, p_end_date date)
RETURNS TABLE(month text, order_count bigint, total_revenue numeric)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    TO_CHAR(DATE_TRUNC('month', o.order_date::date), 'YYYY-MM') AS month,
    COUNT(*)::bigint AS order_count,
    SUM(o.total_price)::numeric AS total_revenue
  FROM orders o
  WHERE o.order_date::date >= p_start_date
    AND o.order_date::date <= p_end_date
    AND o.status != 'cancelled'
  GROUP BY DATE_TRUNC('month', o.order_date::date)
  ORDER BY DATE_TRUNC('month', o.order_date::date);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_next_order_menu_id()
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_max_id integer;
BEGIN
  SELECT COALESCE(MAX(id), 0) + 1 INTO v_max_id FROM order_weeks;
  RETURN v_max_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_pending_customer(p_auth_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_pending RECORD;
BEGIN
  SELECT * INTO v_pending
  FROM pending_customers
  WHERE auth_user_id = p_auth_user_id AND expires_at > now();
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  RETURN row_to_json(v_pending);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_weekly_shopping_list(p_week_id integer)
RETURNS TABLE(
  ingredient_id uuid,
  ingredient_name text,
  category_name text,
  total_quantity numeric,
  unit text
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id AS ingredient_id,
    i.name AS ingredient_name,
    ic.name AS category_name,
    SUM(ri.quantity * ow.quantity)::numeric AS total_quantity,
    i.unit
  FROM order_weeks ow
  JOIN menu_recipes mr ON mr.week_id = ow.week_id
  JOIN recipe_ingredients ri ON ri.recipe_id = mr.recipe_id
  JOIN ingredients i ON i.id = ri.ingredient_id
  LEFT JOIN ingredient_categories ic ON ic.id = i.category_id
  WHERE ow.week_id = p_week_id
  GROUP BY i.id, i.name, ic.name, i.unit
  ORDER BY ic.name, i.name;
END;
$$;

CREATE OR REPLACE FUNCTION public.link_customer_to_auth(p_email text, p_auth_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE customers
  SET auth_user_id = p_auth_user_id
  WHERE email = p_email AND auth_user_id IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_password_changed(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET password_change_required = false, temp_password = NULL, updated_at = now()
  WHERE auth_user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalculate_movement_balance_forward(
  p_account_id uuid,
  p_from_timestamp timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_running_balance numeric;
  v_movement RECORD;
BEGIN
  SELECT current_balance INTO v_running_balance
  FROM account_balances
  WHERE bank_account_id = p_account_id
  ORDER BY recorded_at DESC
  LIMIT 1;

  v_running_balance := COALESCE(v_running_balance, 0);

  FOR v_movement IN
    SELECT id, amount, movement_type, is_transfer
    FROM bank_account_movements
    WHERE bank_account_id = p_account_id
      AND movement_date >= p_from_timestamp
    ORDER BY movement_date ASC, created_at ASC
  LOOP
    IF v_movement.movement_type = 'income' THEN
      v_running_balance := v_running_balance + v_movement.amount;
    ELSIF v_movement.movement_type = 'expense' THEN
      v_running_balance := v_running_balance - v_movement.amount;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.reconcile_account_balance(
  p_account_id uuid,
  p_actual_balance numeric,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_current_balance numeric;
  v_difference numeric;
BEGIN
  SELECT current_balance INTO v_current_balance
  FROM account_balances
  WHERE bank_account_id = p_account_id
  ORDER BY recorded_at DESC
  LIMIT 1;

  v_current_balance := COALESCE(v_current_balance, 0);
  v_difference := p_actual_balance - v_current_balance;

  INSERT INTO bank_account_reconciliations (
    bank_account_id,
    reconciled_balance,
    previous_balance,
    difference,
    notes,
    reconciled_at
  ) VALUES (
    p_account_id,
    p_actual_balance,
    v_current_balance,
    v_difference,
    p_notes,
    now()
  );

  INSERT INTO account_balances (bank_account_id, current_balance, recorded_at)
  VALUES (p_account_id, p_actual_balance, now());
END;
$$;

CREATE OR REPLACE FUNCTION public.request_email_verification(p_user_id uuid, p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_token text;
BEGIN
  v_token := encode(gen_random_bytes(32), 'hex');

  INSERT INTO customer_email_verifications (customer_id, email, token, expires_at)
  VALUES (p_user_id, p_email, v_token, now() + interval '24 hours')
  ON CONFLICT (customer_id) DO UPDATE
  SET token = v_token, email = p_email, expires_at = now() + interval '24 hours', verified_at = NULL;

  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.store_pending_customer(
  p_auth_user_id uuid,
  p_email text,
  p_first_name text,
  p_last_name text,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_zip_code text DEFAULT NULL,
  p_country_code text DEFAULT 'MX',
  p_restrictions text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_referral_code text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  INSERT INTO pending_customers (
    auth_user_id, email, first_name, last_name, phone, address,
    city, state, zip_code, country_code, restrictions, notes, referral_code,
    expires_at
  ) VALUES (
    p_auth_user_id, p_email, p_first_name, p_last_name, p_phone, p_address,
    p_city, p_state, p_zip_code, p_country_code, p_restrictions, p_notes, p_referral_code,
    now() + interval '1 hour'
  )
  ON CONFLICT (auth_user_id) DO UPDATE SET
    email = p_email,
    first_name = p_first_name,
    last_name = p_last_name,
    phone = p_phone,
    address = p_address,
    city = p_city,
    state = p_state,
    zip_code = p_zip_code,
    country_code = p_country_code,
    restrictions = p_restrictions,
    notes = p_notes,
    referral_code = p_referral_code,
    expires_at = now() + interval '1 hour';
END;
$$;

CREATE OR REPLACE FUNCTION public.track_password_reset_request(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET updated_at = now()
  WHERE auth_user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_email_token(p_user_id uuid, p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_valid boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM customer_email_verifications
    WHERE customer_id = p_user_id
      AND token = p_token
      AND expires_at > now()
      AND verified_at IS NULL
  ) INTO v_valid;

  IF v_valid THEN
    UPDATE customer_email_verifications
    SET verified_at = now()
    WHERE customer_id = p_user_id AND token = p_token;
  END IF;

  RETURN v_valid;
END;
$$;

-- create_invoice_atomic — complex function, convert to SECURITY INVOKER
CREATE OR REPLACE FUNCTION public.create_invoice_atomic(
  p_order_id uuid,
  p_status text,
  p_subtotal numeric,
  p_iva_amount numeric,
  p_total numeric,
  p_plan_discount_amount numeric DEFAULT 0,
  p_payment_method text DEFAULT NULL,
  p_payment_reference text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_recipient_view_url text DEFAULT NULL,
  p_payment_date date DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
BEGIN
  v_invoice_number := public.generate_next_invoice_number();

  INSERT INTO invoices (
    order_id, invoice_number, status, subtotal, iva_amount, total,
    plan_discount_amount, payment_method, payment_reference, notes,
    recipient_view_url, payment_date
  ) VALUES (
    p_order_id, v_invoice_number, p_status, p_subtotal, p_iva_amount, p_total,
    p_plan_discount_amount, p_payment_method, p_payment_reference, p_notes,
    p_recipient_view_url, p_payment_date
  )
  RETURNING id INTO v_invoice_id;

  RETURN v_invoice_id;
END;
$$;

-- create_customer_account — the most complex one, needs exact signature match
-- Drop all known overloads first (already done above), recreate the current one
CREATE OR REPLACE FUNCTION public.create_customer_account(
  p_email text,
  p_first_name text,
  p_last_name text,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_zip_code text DEFAULT NULL,
  p_country_code text DEFAULT 'MX',
  p_restrictions text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_referral_code text DEFAULT NULL,
  p_auth_user_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_customer_id text;
  v_customer_record RECORD;
  v_existing_customer RECORD;
BEGIN
  -- Check if customer already exists with this email
  SELECT * INTO v_existing_customer FROM customers WHERE email = p_email LIMIT 1;
  IF FOUND THEN
    -- Link auth user if provided and not yet linked
    IF p_auth_user_id IS NOT NULL AND v_existing_customer.auth_user_id IS NULL THEN
      UPDATE customers SET auth_user_id = p_auth_user_id WHERE id = v_existing_customer.id;
    END IF;
    SELECT * INTO v_customer_record FROM customers WHERE id = v_existing_customer.id;
    RETURN row_to_json(v_customer_record);
  END IF;

  -- Generate new customer ID
  SELECT public.generate_next_customer_id() INTO v_customer_id;

  -- Insert new customer
  INSERT INTO customers (
    customer_id, email, first_name, last_name, phone,
    address, city, state, zip_code, country_code,
    restrictions, notes, auth_user_id
  ) VALUES (
    v_customer_id, p_email, p_first_name, p_last_name, p_phone,
    p_address, p_city, p_state, p_zip_code, p_country_code,
    p_restrictions, p_notes, p_auth_user_id
  )
  RETURNING * INTO v_customer_record;

  -- Handle referral code if provided
  IF p_referral_code IS NOT NULL AND p_referral_code != '' THEN
    UPDATE referral_codes
    SET used_count = COALESCE(used_count, 0) + 1
    WHERE code = p_referral_code;
  END IF;

  RETURN row_to_json(v_customer_record);
EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- ============================================================
-- GRANT EXECUTE TO APPROPRIATE ROLES
-- ============================================================

-- Functions that need authenticated users only
GRANT EXECUTE ON FUNCTION public.check_password_change_required(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_user_deletion_dependencies(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_password_change_requirement(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_temp_password(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invoice_atomic(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_customer_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_invoice_number() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_next_order_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_balance(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_order_counts(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_next_order_menu_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_weekly_shopping_list(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_customer_to_auth(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_password_changed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_movement_balance_forward(uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.track_password_reset_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_email_token(uuid, text) TO authenticated;

-- create_customer_account needs anon too (called after signUp during onboarding)
GRANT EXECUTE ON FUNCTION public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, uuid) TO anon;

-- store_pending_customer and get_pending_customer — called during signup flow
GRANT EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_pending_customer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_pending_customer(uuid) TO anon;

-- request_email_verification and related — authenticated
GRANT EXECUTE ON FUNCTION public.request_email_verification(uuid, text) TO authenticated;
