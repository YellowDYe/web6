/*
  # Fix SECURITY DEFINER function execute privileges

  ## Problem
  All public functions have a blanket `=X/postgres` (PUBLIC) EXECUTE grant which
  means `anon` inherits EXECUTE on every function. Previous REVOKE statements
  only removed explicit role grants but left the PUBLIC grant intact.

  ## Fix
  For each affected function:
  1. REVOKE EXECUTE FROM PUBLIC (removes the inherited anon/authenticated path)
  2. Re-grant only to the roles that legitimately need it:
     - service_role: always (edge functions use this)
     - authenticated: functions called by logged-in frontend users
     - anon: only functions needed pre-login (signup, password reset)

  ## Categories

  ### Internal trigger/timestamp functions — no user access at all
  Only service_role needs these (database engine invokes them as owner).

  ### Authenticated-only functions
  Called by the admin/staff frontend while logged in.

  ### anon + authenticated functions
  Called during signup or password-reset flows before a session exists.
*/

-- ── 1. Internal trigger / timestamp functions — service_role only ────────────

REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_auth_user() TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_customer_auth_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_customer_auth_user() TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_expense_balance_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_expense_balance_change() TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_income_balance_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_income_balance_change() TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_invoice_balance_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_invoice_balance_change() TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_transfer_balance_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_transfer_balance_change() TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_blog_posts_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_blog_posts_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_facturama_config_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_facturama_config_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_paypal_config_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_paypal_config_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_uber_direct_config_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_uber_direct_config_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_uber_direct_deliveries_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_uber_direct_deliveries_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.ensure_single_active_paypal_config() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_single_active_paypal_config() TO service_role;

REVOKE EXECUTE ON FUNCTION public.auto_confirm_email() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auto_confirm_email() TO service_role;

REVOKE EXECUTE ON FUNCTION public.cleanup_expired_email_verifications() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_email_verifications() TO service_role;

REVOKE EXECUTE ON FUNCTION public.cleanup_expired_invitations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_invitations() TO service_role;

REVOKE EXECUTE ON FUNCTION public.log_migration_event(text, text, text, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_migration_event(text, text, text, text, uuid, text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.update_migration_status(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_migration_status(text, text, text) TO service_role;

-- ── 2. Authenticated-only functions (admin/staff frontend, logged-in users) ──

REVOKE EXECUTE ON FUNCTION public.generate_next_order_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_next_order_id() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.generate_next_invoice_number() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_next_invoice_number() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.generate_next_customer_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_next_customer_id() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_next_order_menu_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_next_order_menu_id() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.create_invoice_atomic(text, text, text, text, numeric, numeric, numeric, numeric, numeric, text, text, numeric, numeric, numeric, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_invoice_atomic(text, text, text, text, numeric, numeric, numeric, numeric, numeric, text, text, numeric, numeric, numeric, timestamptz) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.recalculate_movement_balance_forward(text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recalculate_movement_balance_forward(text, timestamptz) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_current_balance(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_current_balance(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_monthly_order_counts(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_monthly_order_counts(integer) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_weekly_shopping_list(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_weekly_shopping_list(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_invitation_system_health() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_invitation_system_health() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.check_user_deletion_dependencies(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_user_deletion_dependencies(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.check_password_change_required(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_password_change_required(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.clear_password_change_requirement(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_password_change_requirement(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.clear_temp_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_temp_password(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.mark_password_changed(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_password_changed(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.create_invited_user(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_invited_user(text, text, text, text, text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.find_orphaned_auth_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_orphaned_auth_users() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.fix_orphaned_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fix_orphaned_user(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.link_auth_to_app_user(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_auth_to_app_user(text, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.link_customer_to_auth(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_customer_to_auth(text, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.link_orphaned_auth_user(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_orphaned_auth_user(text, boolean) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_oauth_only_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_oauth_only_user(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_pending_customer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_pending_customer(uuid) TO authenticated, service_role;

-- ── 3. anon + authenticated — needed pre-login (signup / password reset) ─────

REVOKE EXECUTE ON FUNCTION public.check_customer_email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_customer_email_exists(text) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb, jsonb) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.track_password_reset_request(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_password_reset_request(text) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.request_email_verification(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_email_verification(text, text, text) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.verify_email_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_email_token(text) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated, service_role;
