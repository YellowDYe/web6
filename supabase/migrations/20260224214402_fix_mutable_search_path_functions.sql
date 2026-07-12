/*
  # Fix Mutable Search Path Functions

  Sets search_path = '' on all functions flagged for having a mutable search_path.
  This prevents search_path injection attacks where a malicious schema could
  shadow pg_catalog or public objects.
*/

-- No-argument trigger and utility functions
ALTER FUNCTION public.update_orders_updated_at() SET search_path = '';
ALTER FUNCTION public.update_email_configuration_updated_at() SET search_path = '';
ALTER FUNCTION public.update_shipday_config_updated_at() SET search_path = '';
ALTER FUNCTION public.update_employees_updated_at() SET search_path = '';
ALTER FUNCTION public.update_expenses_updated_at() SET search_path = '';
ALTER FUNCTION public.update_bank_account_transfers_updated_at() SET search_path = '';
ALTER FUNCTION public.update_bank_accounts_updated_at() SET search_path = '';
ALTER FUNCTION public.update_delivery_zones_updated_at() SET search_path = '';
ALTER FUNCTION public.update_delivery_drivers_updated_at() SET search_path = '';
ALTER FUNCTION public.update_paypal_config_updated_at() SET search_path = '';
ALTER FUNCTION public.update_bank_account_reconciliations_updated_at() SET search_path = '';
ALTER FUNCTION public.update_coupons_updated_at() SET search_path = '';
ALTER FUNCTION public.update_account_balances_updated_at() SET search_path = '';
ALTER FUNCTION public.update_pending_password_changes_updated_at() SET search_path = '';
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
ALTER FUNCTION public.generate_next_order_id() SET search_path = '';
ALTER FUNCTION public.get_next_order_menu_id() SET search_path = '';
ALTER FUNCTION public.generate_next_customer_id() SET search_path = '';
ALTER FUNCTION public.generate_ingredient_id() SET search_path = '';
ALTER FUNCTION public.cleanup_expired_invitations() SET search_path = '';
ALTER FUNCTION public.cleanup_expired_email_verifications() SET search_path = '';
ALTER FUNCTION public.sync_invoice_status_from_paypal() SET search_path = '';
ALTER FUNCTION public.ensure_single_active_paypal_config() SET search_path = '';
ALTER FUNCTION public.handle_new_auth_user() SET search_path = '';
ALTER FUNCTION public.handle_new_user() SET search_path = '';
ALTER FUNCTION public.handle_new_customer_auth_user() SET search_path = '';
ALTER FUNCTION public.set_invoice_payment_date() SET search_path = '';
ALTER FUNCTION public.auto_confirm_email() SET search_path = '';
ALTER FUNCTION public.populate_initial_movement_balances() SET search_path = '';
ALTER FUNCTION public.handle_movement_insert_before() SET search_path = '';
ALTER FUNCTION public.handle_movement_insert_after() SET search_path = '';
ALTER FUNCTION public.handle_movement_insert() SET search_path = '';
ALTER FUNCTION public.handle_movement_update_before() SET search_path = '';
ALTER FUNCTION public.handle_movement_update_after() SET search_path = '';
ALTER FUNCTION public.handle_movement_delete() SET search_path = '';
ALTER FUNCTION public.get_invitation_system_health() SET search_path = '';
ALTER FUNCTION public.find_orphaned_auth_users() SET search_path = '';

-- Functions with arguments (correct signatures)
ALTER FUNCTION public.get_weekly_shopping_list(target_week_id text) SET search_path = '';
ALTER FUNCTION public.get_monthly_order_counts(months_back integer) SET search_path = '';
ALTER FUNCTION public.get_account_starting_balance(p_account_id text) SET search_path = '';
ALTER FUNCTION public.link_orphaned_auth_user(auth_user_email text, force_link boolean) SET search_path = '';
ALTER FUNCTION public.fix_orphaned_user(p_auth_user_id uuid) SET search_path = '';
ALTER FUNCTION public.link_customer_to_auth(p_email text, p_auth_user_id uuid) SET search_path = '';
ALTER FUNCTION public.is_oauth_only_user(user_id uuid) SET search_path = '';
ALTER FUNCTION public.request_email_verification(p_email text, p_ip_address text, p_user_agent text) SET search_path = '';
ALTER FUNCTION public.verify_email_token(p_token text) SET search_path = '';
ALTER FUNCTION public.get_pending_customer(p_auth_user_id uuid) SET search_path = '';
ALTER FUNCTION public.repair_account_balance(p_account_id text) SET search_path = '';
ALTER FUNCTION public.recalculate_account_balances(p_account_id text, p_from_date date) SET search_path = '';
ALTER FUNCTION public.recalculate_movement_balance_forward(p_account_id text, p_from_date timestamp with time zone) SET search_path = '';
ALTER FUNCTION public.adjust_account_balance(p_account_id text, p_amount_change numeric, p_movement_id text, p_movement_date timestamp with time zone, p_movement_table text) SET search_path = '';
ALTER FUNCTION public.update_migration_status(p_email text, p_status text, p_notes text) SET search_path = '';
ALTER FUNCTION public.log_migration_event(p_user_email text, p_migration_type text, p_status text, p_firebase_uid text, p_auth_user_id uuid, p_error_message text) SET search_path = '';

-- store_pending_customer
ALTER FUNCTION public.store_pending_customer(
  p_auth_user_id uuid, p_email text, p_nombre text, p_apellidos text,
  p_telefono text, p_rfc text, p_razon_social text, p_regimen_fiscal text,
  p_uso_cfdi text, p_codigo_postal text, p_estado text, p_ciudad text,
  p_colonia text, p_calle text, p_numero_exterior text, p_numero_interior text,
  p_referencias text, p_customer_notes text
) SET search_path = '';

-- create_customer_account (two overloads)
ALTER FUNCTION public.create_customer_account(
  p_auth_user_id uuid, p_email text, p_nombre text, p_apellidos text,
  p_telefono text, p_rfc text, p_razon_social text, p_regimen_fiscal text,
  p_uso_cfdi text, p_codigo_postal text, p_estado text, p_ciudad text,
  p_colonia text, p_calle text, p_numero_exterior text, p_numero_interior text,
  p_referencias text, p_customer_notes text, p_existing_customer_id uuid,
  p_customer_restrictions jsonb
) SET search_path = '';

ALTER FUNCTION public.create_customer_account(
  p_auth_user_id uuid, p_email text, p_nombre text, p_apellidos text,
  p_telefono text, p_rfc text, p_razon_social text, p_regimen_fiscal text,
  p_uso_cfdi text, p_codigo_postal text, p_estado text, p_ciudad text,
  p_colonia text, p_calle text, p_numero_exterior text, p_numero_interior text,
  p_referencias text, p_customer_notes text, p_existing_customer_id uuid,
  p_customer_restrictions jsonb, p_family_members jsonb
) SET search_path = '';
