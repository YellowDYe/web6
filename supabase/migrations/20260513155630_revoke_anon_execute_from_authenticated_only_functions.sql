/*
  # Revoke anon EXECUTE from functions that require authenticated callers

  ## Problem
  Many SECURITY DEFINER functions are callable by the `anon` role via
  `/rest/v1/rpc/...`, but they should only be callable by authenticated users
  (app staff or customers). Leaving anon access open allows unauthenticated
  requests to invoke privileged logic.

  ## Changes
  Revoke EXECUTE from `anon` for all functions that are only legitimately
  called by authenticated sessions (frontend app or customer portal).

  ## Functions affected
  - check_customer_email_exists         — called during customer signup flow (needs anon for pre-auth check)
  - create_customer_account             — called after Supabase auth.signUp, user may be briefly anon
  - request_email_verification          — called pre-login, needs anon
  - verify_email_token                  — called pre-login, needs anon
  - track_password_reset_request        — called from forgot-password page (unauthenticated)
  - store_pending_customer              — called during signup
  - get_pending_customer                — called during signup
  - All others below do NOT need anon access
*/

-- Functions that the frontend calls only when the user IS authenticated
-- (admin/staff actions)
REVOKE EXECUTE ON FUNCTION public.check_user_deletion_dependencies(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_password_change_required(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.clear_password_change_requirement(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.clear_temp_password(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_invited_user(text, text, text, text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_invoice_atomic(text, text, text, text, numeric, numeric, numeric, numeric, numeric, text, text, numeric, numeric, numeric, timestamptz) FROM anon;
REVOKE EXECUTE ON FUNCTION public.find_orphaned_auth_users() FROM anon;
REVOKE EXECUTE ON FUNCTION public.fix_orphaned_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_next_customer_id() FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_next_invoice_number() FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_next_order_id() FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_current_balance(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_invitation_system_health() FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_monthly_order_counts(integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_next_order_menu_id() FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_weekly_shopping_list(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_oauth_only_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.link_auth_to_app_user(text, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.link_customer_to_auth(text, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.link_orphaned_auth_user(text, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_migration_event(text, text, text, text, uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.mark_password_changed(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.recalculate_movement_balance_forward(text, timestamptz) FROM anon;
REVOKE EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) FROM anon;
REVOKE EXECUTE ON FUNCTION public.update_migration_status(text, text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_email_verifications() FROM anon;
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_invitations() FROM anon;
REVOKE EXECUTE ON FUNCTION public.auto_confirm_email() FROM anon;
