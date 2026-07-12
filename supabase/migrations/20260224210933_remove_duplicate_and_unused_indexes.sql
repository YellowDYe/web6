/*
  # Remove Duplicate and Unused Indexes

  1. Duplicate Indexes Removed:
     - customers: keeps customers_email_idx, drops customers_email_search_idx and idx_customers_email_lookup
     - customers: keeps idx_customers_email_verified, drops customers_email_verified_idx
     - invoices: keeps invoices_order_id_idx, drops idx_invoices_order_id

  2. Unused Indexes Removed:
     All indexes that have never been used by the query planner are dropped
     to reduce storage overhead and write amplification.
*/

-- ============================================================
-- DUPLICATE INDEXES
-- ============================================================
DROP INDEX IF EXISTS public.customers_email_search_idx;
DROP INDEX IF EXISTS public.idx_customers_email_lookup;
DROP INDEX IF EXISTS public.customers_email_verified_idx;
DROP INDEX IF EXISTS public.idx_invoices_order_id;

-- ============================================================
-- UNUSED INDEXES
-- ============================================================

-- order_weeks
DROP INDEX IF EXISTS public.order_weeks_family_member_id_idx;

-- discounts
DROP INDEX IF EXISTS public.discounts_discount_id_idx;
DROP INDEX IF EXISTS public.discounts_meal_plans_id_idx;
DROP INDEX IF EXISTS public.discounts_threshold_idx;
DROP INDEX IF EXISTS public.discounts_expires_at_idx;
DROP INDEX IF EXISTS public.discounts_meal_plan_threshold_idx;

-- invoices
DROP INDEX IF EXISTS public.invoices_customer_email_idx;
DROP INDEX IF EXISTS public.invoices_plan_discount_idx;
DROP INDEX IF EXISTS public.invoices_delivery_tax_amount_idx;
DROP INDEX IF EXISTS public.invoices_recipient_view_url_idx;
DROP INDEX IF EXISTS public.invoices_custom_discount_idx;
DROP INDEX IF EXISTS public.invoices_coupon_discount_idx;

-- app_users
DROP INDEX IF EXISTS public.idx_app_users_role_id_active;
DROP INDEX IF EXISTS public.idx_app_users_email;
DROP INDEX IF EXISTS public.idx_app_users_role_id;
DROP INDEX IF EXISTS public.idx_app_users_firebase_uid_legacy;
DROP INDEX IF EXISTS public.idx_app_users_password_change;
DROP INDEX IF EXISTS public.idx_app_users_temp_password;

-- subscription_orders
DROP INDEX IF EXISTS public.idx_subscription_orders_subscription_id;
DROP INDEX IF EXISTS public.idx_subscription_orders_scheduled_for;
DROP INDEX IF EXISTS public.idx_subscription_orders_status;

-- customers
DROP INDEX IF EXISTS public.customers_country_code_idx;
DROP INDEX IF EXISTS public.customers_account_status_idx;
DROP INDEX IF EXISTS public.customers_email_verified_idx;
DROP INDEX IF EXISTS public.idx_customers_profile_setup_completed;

-- role_permissions
DROP INDEX IF EXISTS public.idx_role_permissions_permission_id;

-- user_invitations
DROP INDEX IF EXISTS public.idx_user_invitations_email;
DROP INDEX IF EXISTS public.idx_user_invitations_accepted_at;
DROP INDEX IF EXISTS public.idx_user_invitations_expires_at;
DROP INDEX IF EXISTS public.idx_user_invitations_email_pending;
DROP INDEX IF EXISTS public.idx_user_invitations_accepted_by;
DROP INDEX IF EXISTS public.idx_user_invitations_invited_by;
DROP INDEX IF EXISTS public.idx_user_invitations_created_user_id;

-- taxes
DROP INDEX IF EXISTS public.taxes_tax_id_idx;

-- recipes
DROP INDEX IF EXISTS public.recipes_recipe_container_idx;
DROP INDEX IF EXISTS public.recipe_steps_ingredient_id_idx;
DROP INDEX IF EXISTS public.recipe_steps_cooking_step_id_idx;

-- bank_account_transfers
DROP INDEX IF EXISTS public.bank_account_transfers_created_at_idx;

-- suppliers
DROP INDEX IF EXISTS public.suppliers_category_idx;
DROP INDEX IF EXISTS public.suppliers_rfc_idx;
DROP INDEX IF EXISTS public.suppliers_postal_code_idx;
DROP INDEX IF EXISTS public.suppliers_neighborhood_idx;

-- loyalty
DROP INDEX IF EXISTS public.idx_loyalty_accounts_tier;
DROP INDEX IF EXISTS public.idx_loyalty_point_transactions_created_at;
DROP INDEX IF EXISTS public.idx_loyalty_reward_redemptions_code;
DROP INDEX IF EXISTS public.idx_loyalty_reward_redemptions_status;

-- delivery_drivers
DROP INDEX IF EXISTS public.delivery_drivers_driver_name_idx;
DROP INDEX IF EXISTS public.delivery_drivers_is_active_idx;
DROP INDEX IF EXISTS public.delivery_drivers_email_idx;

-- bank_account_reconciliations
DROP INDEX IF EXISTS public.idx_reconciliations_created_at;
DROP INDEX IF EXISTS public.idx_reconciliations_created_by;

-- email_verifications
DROP INDEX IF EXISTS public.idx_email_verifications_token;
DROP INDEX IF EXISTS public.idx_email_verifications_email;
DROP INDEX IF EXISTS public.idx_email_verifications_expires;

-- employees
DROP INDEX IF EXISTS public.employees_email_idx;
DROP INDEX IF EXISTS public.employees_employee_id_idx;
DROP INDEX IF EXISTS public.employees_numero_empleado_idx;
DROP INDEX IF EXISTS public.employees_nombre_idx;

-- pending_password_changes
DROP INDEX IF EXISTS public.idx_pending_password_changes_created;

-- menu_recipes
DROP INDEX IF EXISTS public.menu_recipes_created_at_idx;

-- incomes
DROP INDEX IF EXISTS public.idx_incomes_payment_date;

-- cms
DROP INDEX IF EXISTS public.idx_cms_media_uploaded_by;
DROP INDEX IF EXISTS public.idx_cms_modules_name;

-- coupons
DROP INDEX IF EXISTS public.idx_coupons_active;

-- subscriptions
DROP INDEX IF EXISTS public.idx_subscriptions_status;
DROP INDEX IF EXISTS public.idx_subscriptions_next_delivery_date;
DROP INDEX IF EXISTS public.idx_subscription_history_subscription_id;

-- referrals
DROP INDEX IF EXISTS public.idx_referral_codes_code;
DROP INDEX IF EXISTS public.idx_referrals_status;

-- orders / stripe
DROP INDEX IF EXISTS public.orders_stripe_payment_intent_id_idx;
DROP INDEX IF EXISTS public.orders_stripe_payment_status_idx;
DROP INDEX IF EXISTS public.stripe_payment_intents_status_idx;
DROP INDEX IF EXISTS public.stripe_payment_intents_created_at_idx;

-- protein_orders
DROP INDEX IF EXISTS public.protein_orders_protein_plan_id_idx;
DROP INDEX IF EXISTS public.protein_orders_customer_id_idx;
DROP INDEX IF EXISTS public.protein_orders_order_id_idx;

-- expenses
DROP INDEX IF EXISTS public.expenses_supplier_id_idx;
