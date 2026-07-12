
/*
  # Drop Old SECURITY DEFINER Function Overloads and Restrict Access

  The scanner found legacy SECURITY DEFINER overloads (with text-based IDs and
  Spanish-named parameters) that were left behind when newer SECURITY INVOKER
  versions were created. This migration:

  1. Drops all old SECURITY DEFINER overloads identified by the scanner
  2. For functions that MUST stay SECURITY DEFINER (access auth.users):
     - Revokes EXECUTE from PUBLIC (removes anon inheritance)
     - Grants only to authenticated role (or no role for internal functions)
  3. Handles check_customer_email_exists: must keep anon for pre-login use,
     but we revoke from PUBLIC first then re-grant only to anon + authenticated

  Functions dropped (old SECURITY DEFINER overloads with text params):
  - check_user_deletion_dependencies(text)
  - clear_password_change_requirement(text)
  - clear_temp_password(text)
  - create_customer_account(uuid, text, text, text, ...) - 20-param and 21-param variants
  - create_invoice_atomic(text, text, text, text, ...) - 15-param text variant
  - get_current_balance(text)
  - get_monthly_order_counts(integer)
  - get_weekly_shopping_list(text)
  - link_auth_to_app_user(text, uuid)
  - recalculate_movement_balance_forward(text, timestamptz)
  - reconcile_account_balance(text, numeric, numeric, timestamptz)
  - request_email_verification(text, text, text)
  - store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text) - 18-param variant
  - track_password_reset_request(text)
  - verify_email_token(text)

  Functions kept but access-restricted (SECURITY DEFINER, access auth.users):
  - check_customer_email_exists(text) - keep anon + authenticated (pre-login use)
  - create_invited_user(text, text, text, text, text) - authenticated only
  - find_orphaned_auth_users() - authenticated only
  - fix_orphaned_user(uuid) - authenticated only
  - get_invitation_system_health() - authenticated only
  - is_oauth_only_user(uuid) - authenticated only
  - link_orphaned_auth_user(text, boolean) - authenticated only
*/

-- ============================================================
-- STEP 1: DROP OLD SECURITY DEFINER OVERLOADS
-- ============================================================

-- check_user_deletion_dependencies(text) — old overload
DROP FUNCTION IF EXISTS public.check_user_deletion_dependencies(text);

-- clear_password_change_requirement(text) — old overload
DROP FUNCTION IF EXISTS public.clear_password_change_requirement(text);

-- clear_temp_password(text) — old overload operating on user_invitations
DROP FUNCTION IF EXISTS public.clear_temp_password(text);

-- create_customer_account — two old SECURITY DEFINER overloads with uuid+text params
DROP FUNCTION IF EXISTS public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb);
DROP FUNCTION IF EXISTS public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb, jsonb);

-- create_invoice_atomic — old SECURITY DEFINER overload with text order_id
DROP FUNCTION IF EXISTS public.create_invoice_atomic(text, text, text, text, numeric, numeric, numeric, numeric, numeric, text, text, numeric, numeric, numeric, timestamptz);

-- get_current_balance(text) — old overload
DROP FUNCTION IF EXISTS public.get_current_balance(text);

-- get_monthly_order_counts(integer) — old overload
DROP FUNCTION IF EXISTS public.get_monthly_order_counts(integer);

-- get_weekly_shopping_list(text) — old overload
DROP FUNCTION IF EXISTS public.get_weekly_shopping_list(text);

-- link_auth_to_app_user(text, uuid) — this function itself is the only overload, convert below
-- recalculate_movement_balance_forward(text, timestamptz) — old overload
DROP FUNCTION IF EXISTS public.recalculate_movement_balance_forward(text, timestamptz);

-- reconcile_account_balance(text, numeric, numeric, timestamptz) — old overload
DROP FUNCTION IF EXISTS public.reconcile_account_balance(text, numeric, numeric, timestamptz);

-- request_email_verification(text, text, text) — old overload
DROP FUNCTION IF EXISTS public.request_email_verification(text, text, text);

-- store_pending_customer — old 18-param SECURITY DEFINER overload with Spanish names
DROP FUNCTION IF EXISTS public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text);

-- track_password_reset_request(text) — old overload
DROP FUNCTION IF EXISTS public.track_password_reset_request(text);

-- verify_email_token(text) — old single-param overload
DROP FUNCTION IF EXISTS public.verify_email_token(text);

-- ============================================================
-- STEP 2: HANDLE link_auth_to_app_user — convert to SECURITY INVOKER
-- It only touches app_users (public schema), safe to convert
-- ============================================================

DROP FUNCTION IF EXISTS public.link_auth_to_app_user(text, uuid);

CREATE OR REPLACE FUNCTION public.link_auth_to_app_user(p_email text, p_auth_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id text;
BEGIN
  UPDATE app_users
  SET auth_user_id = p_auth_user_id,
      migrated_to_supabase_at = now(),
      updated_at = now()
  WHERE lower(email) = lower(p_email)
    AND auth_user_id IS NULL
  RETURNING id INTO v_user_id;

  IF v_user_id IS NOT NULL THEN
    RETURN json_build_object('success', true, 'user_id', v_user_id);
  ELSE
    RETURN json_build_object('success', false, 'message', 'User not found or already linked');
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.link_auth_to_app_user(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.link_auth_to_app_user(text, uuid) TO authenticated;

-- ============================================================
-- STEP 3: RESTRICT ACCESS ON REMAINING SECURITY DEFINER FUNCTIONS
-- (functions that access auth.users — must stay SECURITY DEFINER)
-- ============================================================

-- check_customer_email_exists — needs anon for pre-login email check
REVOKE ALL ON FUNCTION public.check_customer_email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_customer_email_exists(text) TO anon;
GRANT EXECUTE ON FUNCTION public.check_customer_email_exists(text) TO authenticated;

-- create_invited_user — admin only, authenticated
REVOKE ALL ON FUNCTION public.create_invited_user(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_invited_user(text, text, text, text, text) TO authenticated;

-- find_orphaned_auth_users — admin only, authenticated
REVOKE ALL ON FUNCTION public.find_orphaned_auth_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_orphaned_auth_users() TO authenticated;

-- fix_orphaned_user — admin only, authenticated
REVOKE ALL ON FUNCTION public.fix_orphaned_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fix_orphaned_user(uuid) TO authenticated;

-- get_invitation_system_health — admin only, authenticated
REVOKE ALL ON FUNCTION public.get_invitation_system_health() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invitation_system_health() TO authenticated;

-- is_oauth_only_user — authenticated
REVOKE ALL ON FUNCTION public.is_oauth_only_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_oauth_only_user(uuid) TO authenticated;

-- link_orphaned_auth_user — admin only, authenticated
REVOKE ALL ON FUNCTION public.link_orphaned_auth_user(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.link_orphaned_auth_user(text, boolean) TO authenticated;

-- ============================================================
-- STEP 4: ALSO REVOKE PUBLIC FROM ALL SECURITY INVOKER FUNCTIONS
-- (belt-and-suspenders: ensure no anon access except where intended)
-- ============================================================

REVOKE ALL ON FUNCTION public.check_user_deletion_dependencies(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_user_deletion_dependencies(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.clear_password_change_requirement(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_password_change_requirement(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.clear_temp_password(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_temp_password(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.create_invoice_atomic(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_invoice_atomic(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text, date) TO authenticated;

REVOKE ALL ON FUNCTION public.generate_next_customer_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_customer_id() TO authenticated;

REVOKE ALL ON FUNCTION public.generate_next_invoice_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_invoice_number() TO authenticated;

REVOKE ALL ON FUNCTION public.generate_next_order_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_next_order_id() TO authenticated;

REVOKE ALL ON FUNCTION public.get_current_balance(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_current_balance(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_monthly_order_counts(date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_monthly_order_counts(date, date) TO authenticated;

REVOKE ALL ON FUNCTION public.get_next_order_menu_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_next_order_menu_id() TO authenticated;

REVOKE ALL ON FUNCTION public.get_weekly_shopping_list(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_weekly_shopping_list(integer) TO authenticated;

REVOKE ALL ON FUNCTION public.mark_password_changed(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_password_changed(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.recalculate_movement_balance_forward(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalculate_movement_balance_forward(uuid, timestamptz) TO authenticated;

REVOKE ALL ON FUNCTION public.reconcile_account_balance(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(uuid, numeric, text) TO authenticated;

REVOKE ALL ON FUNCTION public.track_password_reset_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_password_reset_request(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.verify_email_token(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_email_token(uuid, text) TO authenticated;

-- create_customer_account — anon + authenticated (called during signup flow)
REVOKE ALL ON FUNCTION public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_account(text, text, text, text, text, text, text, text, text, text, text, text, uuid) TO anon;

-- store_pending_customer — anon + authenticated (signup flow)
REVOKE ALL ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text) TO anon;

-- get_pending_customer — anon + authenticated (signup flow)
REVOKE ALL ON FUNCTION public.get_pending_customer(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pending_customer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_pending_customer(uuid) TO anon;

-- request_email_verification — authenticated only
REVOKE ALL ON FUNCTION public.request_email_verification(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_email_verification(uuid, text) TO authenticated;

-- link_customer_to_auth — authenticated only
REVOKE ALL ON FUNCTION public.link_customer_to_auth(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.link_customer_to_auth(text, uuid) TO authenticated;

-- check_password_change_required — authenticated only
REVOKE ALL ON FUNCTION public.check_password_change_required(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_password_change_required(uuid) TO authenticated;
