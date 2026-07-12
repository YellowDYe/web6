/*
  # Revoke anon from functions that don't need pre-login access

  ## Analysis
  - check_customer_email_exists: called pre-signup before auth session exists → keep anon
  - create_customer_account: called AFTER supabase.auth.signUp() returns, user is already
    authenticated → revoke anon
  - track_password_reset_request: called by authenticated admin only → revoke anon
  - request_email_verification: not called from frontend → revoke anon
  - verify_email_token: not called from frontend → revoke anon
  - store_pending_customer: not called from frontend → revoke anon

  ## Changes
  Revoke anon from 5 functions that have no legitimate pre-login use case.
  check_customer_email_exists retains anon as it is called on the signup page
  before a session is established.
*/

REVOKE EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.track_password_reset_request(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.request_email_verification(text, text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.verify_email_token(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text) FROM anon;
