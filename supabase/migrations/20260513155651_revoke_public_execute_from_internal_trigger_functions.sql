/*
  # Revoke public EXECUTE from internal trigger and utility functions

  ## Problem
  Trigger functions and internal balance/timestamp helpers are callable by both
  `anon` and `authenticated` via /rest/v1/rpc. These functions are only meant to
  be invoked by the database trigger system (as SECURITY DEFINER), never
  directly by API callers. Exposing them via RPC is unnecessary and widens the
  attack surface.

  ## Changes
  Revoke EXECUTE from both `anon` and `authenticated` for:
  - All trigger handler functions (balance change, timestamp update, etc.)
  - Internal admin-only utilities (orphan fixers, migration helpers, etc.)
    that should only be called by the service role (edge functions)

  ## Note
  Trigger functions are invoked by the database engine as the function owner
  (SECURITY DEFINER), so revoking user-role EXECUTE does not break triggers.
*/

-- ── Timestamp update triggers ────────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.update_blog_posts_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_facturama_config_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_paypal_config_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_uber_direct_config_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_uber_direct_deliveries_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ensure_single_active_paypal_config() FROM anon, authenticated;

-- ── Balance change triggers ──────────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.record_expense_balance_change() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_income_balance_change() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_invoice_balance_change() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_transfer_balance_change() FROM anon, authenticated;

-- ── Auth user triggers ───────────────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_customer_auth_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
