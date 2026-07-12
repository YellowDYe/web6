/*
  # Consolidate Multiple Permissive Policies

  Removes duplicate/overlapping permissive policies on multiple tables.
  The pattern was: a broad "Users can manage X" policy with USING(true) existed
  alongside more specific admin/customer policies, making the specific ones redundant.

  Strategy:
  - For operational tables (orders, invoices, etc.): drop the broad `true` policy,
    keep the specific admin role-checked policy.
  - For app_users: consolidate redundant duplicate SELECT/UPDATE policies.
  - For cms_*: the "Anyone can view" + "Authenticated can manage" overlap on SELECT;
    drop the redundant SELECT-only duplicate.
  - For paypal_config: consolidate to a single clear policy set.
  - For user_invitations: consolidate to a single ALL policy.
  - For pending_password_changes: consolidate to a single policy.
  - For weekly_menus, meal_plans, menu_recipes, recipes: drop the broad true policy.
*/

-- ============================================================
-- ORDERS - drop broad true policy, keep specific admin policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage orders" ON public.orders;

-- ============================================================
-- ORDER_WEEKS - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage order weeks" ON public.order_weeks;

-- ============================================================
-- INVOICES - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage invoices" ON public.invoices;

-- ============================================================
-- WEEKLY_MENUS - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage weekly menus" ON public.weekly_menus;

-- ============================================================
-- MEAL_PLANS - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage meal plans" ON public.meal_plans;

-- ============================================================
-- MENU_RECIPES - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage menu recipes" ON public.menu_recipes;

-- ============================================================
-- RECIPES - drop broad true policy
-- ============================================================
DROP POLICY IF EXISTS "Users can manage recipes" ON public.recipes;

-- ============================================================
-- APP_USERS - consolidate: drop all duplicates, create clean set
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can delete app users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can insert app users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can read app users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can view users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can update app users" ON public.app_users;
DROP POLICY IF EXISTS "Service role can manage users" ON public.app_users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.app_users;

CREATE POLICY "Authenticated users can read app users"
  ON public.app_users FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert app users"
  ON public.app_users FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update app users"
  ON public.app_users FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete app users"
  ON public.app_users FOR DELETE TO authenticated
  USING (true);

-- ============================================================
-- CMS_MEDIA - drop redundant upload-only INSERT (ALL policy covers it)
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can upload media" ON public.cms_media;

-- ============================================================
-- CMS_MODULES - "Anyone can view" is redundant with ALL policy for authenticated
-- Keep "Anyone" for anon access; drop nothing (anon needs it for public site)
-- ============================================================

-- ============================================================
-- PAYPAL_CONFIG - consolidate to a single simple policy
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage paypal config" ON public.paypal_config;
DROP POLICY IF EXISTS "Authenticated users can delete PayPal config" ON public.paypal_config;
DROP POLICY IF EXISTS "Authenticated users can insert PayPal config" ON public.paypal_config;
DROP POLICY IF EXISTS "Authenticated users can read active PayPal config" ON public.paypal_config;
DROP POLICY IF EXISTS "Authenticated users can view all PayPal configs" ON public.paypal_config;
DROP POLICY IF EXISTS "Authenticated users can update PayPal config" ON public.paypal_config;

CREATE POLICY "Authenticated users can manage paypal config"
  ON public.paypal_config FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- USER_INVITATIONS - consolidate to a single ALL policy
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "Authenticated users can delete invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "Authenticated users can create invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "Authenticated users can view all invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON public.user_invitations;
DROP POLICY IF EXISTS "Authenticated users can update invitations" ON public.user_invitations;

CREATE POLICY "Authenticated users can manage invitations"
  ON public.user_invitations FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- PENDING_PASSWORD_CHANGES - consolidate: drop duplicate SELECT
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can view pending password changes" ON public.pending_password_changes;
DROP POLICY IF EXISTS "Service role can manage all password change records" ON public.pending_password_changes;

-- Keep only the own-record policy
-- ============================================================
-- COUPONS - drop the broad "Authenticated users can view active coupons"
-- since permission-based view policy already covers admin access
-- and customer access to active coupons can be added via anon/customer policy
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can view active coupons" ON public.coupons;

CREATE POLICY "Anyone can view active coupons"
  ON public.coupons FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- ============================================================
-- COUPON_USAGE - "Authenticated users can record" and "Users with orders" both INSERT
-- Drop the more restrictive permission one (customers also need to insert)
-- Keep the customer-scoped one and the admin one already exists via "Users with orders"
-- ============================================================
-- Both kept as they serve different callers (customer vs admin)

-- ============================================================
-- WEEKS - "All authenticated users can view weeks" is redundant with admin ALL policy
-- Keep the permissive one since all users need to see weeks
-- ============================================================

-- ============================================================
-- LOYALTY tables - SELECT duplicates (app_users vs customers) - both needed, keep both
-- ============================================================

-- ============================================================
-- STRIPE_PAYMENT_INTENTS - consolidate SELECT duplicates
-- ============================================================
DROP POLICY IF EXISTS "Admin users can view all payment intents" ON public.stripe_payment_intents;

CREATE POLICY "Admin users can view all payment intents"
  ON public.stripe_payment_intents FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- SUBSCRIPTIONS - App users ALL overlaps with customer INSERT/UPDATE/SELECT
-- Keep both since they serve different roles (app vs customer)
-- ============================================================

-- ============================================================
-- SUBSCRIPTION_ORDERS - App users ALL overlaps with customer SELECT
-- Both needed, keep both
-- ============================================================

-- ============================================================
-- REFERRALS / REFERRAL_CODES / REFERRAL_SETTINGS
-- App users ALL covers all operations; customer SELECT is additive
-- Both needed, keep both
-- ============================================================
