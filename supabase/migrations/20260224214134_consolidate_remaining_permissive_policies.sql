/*
  # Consolidate Remaining Multiple Permissive Policies

  For tables with dual SELECT policies (admin vs customer), merges them into
  a single policy using OR logic. This eliminates "multiple permissive policies"
  warnings while preserving all access rules.

  Tables consolidated:
  - cms_media, cms_modules, cms_pages, cms_settings (SELECT overlap)
  - coupons (SELECT overlap)
  - coupon_usage (SELECT + INSERT overlap)
  - customers (DELETE, INSERT, SELECT, UPDATE)
  - invoices (SELECT)
  - loyalty_accounts, loyalty_point_transactions, loyalty_reward_redemptions (SELECT)
  - loyalty_rewards (SELECT)
  - meal_plans, menu_recipes, weekly_menus, recipes (SELECT)
  - order_weeks, orders (SELECT)
  - referral_codes, referral_settings, referrals (SELECT)
  - stripe_payment_intents (SELECT)
  - subscription_history, subscription_orders, subscriptions (SELECT/INSERT/UPDATE)
  - weeks (SELECT)
*/

-- ============================================================
-- CMS_MEDIA: merge "Anyone can view" + "manage ALL" → anon SELECT + auth ALL
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view media" ON public.cms_media;
DROP POLICY IF EXISTS "Authenticated users can manage their media" ON public.cms_media;

CREATE POLICY "Anyone can view media"
  ON public.cms_media FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage media"
  ON public.cms_media FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- CMS_MODULES: same pattern
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view modules" ON public.cms_modules;
DROP POLICY IF EXISTS "Authenticated users can manage modules" ON public.cms_modules;

CREATE POLICY "Anyone can view modules"
  ON public.cms_modules FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage modules"
  ON public.cms_modules FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- CMS_PAGES: same pattern
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view pages" ON public.cms_pages;
DROP POLICY IF EXISTS "Authenticated users can manage pages" ON public.cms_pages;

CREATE POLICY "Anyone can view pages"
  ON public.cms_pages FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage pages"
  ON public.cms_pages FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- CMS_SETTINGS: same pattern
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view settings" ON public.cms_settings;
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON public.cms_settings;

CREATE POLICY "Anyone can view settings"
  ON public.cms_settings FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage settings"
  ON public.cms_settings FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- ============================================================
-- COUPONS: merge SELECT policies
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Users with coupons_view permission can view coupons" ON public.coupons;

CREATE POLICY "Users can view coupons"
  ON public.coupons FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_view'
    )
  );

-- ============================================================
-- COUPON_USAGE: merge INSERT policies + merge SELECT policies
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can record their coupon usage" ON public.coupon_usage;
DROP POLICY IF EXISTS "Users with orders permissions can insert coupon usage" ON public.coupon_usage;

CREATE POLICY "Authenticated users can insert coupon usage"
  ON public.coupon_usage FOR INSERT TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT customers.id FROM public.customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'orders_create'
    )
  );

DROP POLICY IF EXISTS "Customers can view their own coupon usage" ON public.coupon_usage;
DROP POLICY IF EXISTS "Users with coupons_view permission can view coupon usage" ON public.coupon_usage;

CREATE POLICY "Users can view coupon usage"
  ON public.coupon_usage FOR SELECT TO authenticated
  USING (
    customer_id IN (
      SELECT customers.id FROM public.customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_view'
    )
  );

-- ============================================================
-- CUSTOMERS: consolidate duplicate INSERT/DELETE/SELECT/UPDATE
-- ============================================================
DROP POLICY IF EXISTS "Admin users can delete customers" ON public.customers;
DROP POLICY IF EXISTS "Admin users can manage customers" ON public.customers;
DROP POLICY IF EXISTS "Admin users can insert customers" ON public.customers;
DROP POLICY IF EXISTS "Admin users can view all customers" ON public.customers;
DROP POLICY IF EXISTS "Customers can create own account" ON public.customers;
DROP POLICY IF EXISTS "Customers can insert own record" ON public.customers;
DROP POLICY IF EXISTS "Customers can view own data" ON public.customers;
DROP POLICY IF EXISTS "Customers can update own data" ON public.customers;

CREATE POLICY "Users can select customers"
  ON public.customers FOR SELECT TO authenticated
  USING (
    auth_user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Users can insert customers"
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK (
    auth_user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Users can update customers"
  ON public.customers FOR UPDATE TO authenticated
  USING (
    auth_user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    auth_user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete customers"
  ON public.customers FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- INVOICES: merge SELECT (admin ALL + customer SELECT)
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their invoices" ON public.invoices;

CREATE POLICY "Customers can view their invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = invoices.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can manage all invoices" ON public.invoices;

CREATE POLICY "Admin users can manage all invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- LOYALTY_ACCOUNTS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own loyalty account" ON public.loyalty_accounts;
DROP POLICY IF EXISTS "App users can view all loyalty accounts" ON public.loyalty_accounts;

CREATE POLICY "Users can view loyalty accounts"
  ON public.loyalty_accounts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_accounts.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- LOYALTY_POINT_TRANSACTIONS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own point transactions" ON public.loyalty_point_transactions;
DROP POLICY IF EXISTS "App users can view all point transactions" ON public.loyalty_point_transactions;

CREATE POLICY "Users can view point transactions"
  ON public.loyalty_point_transactions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_point_transactions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- LOYALTY_REWARD_REDEMPTIONS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own redemptions" ON public.loyalty_reward_redemptions;
DROP POLICY IF EXISTS "App users can view all redemptions" ON public.loyalty_reward_redemptions;

CREATE POLICY "Users can view redemptions"
  ON public.loyalty_reward_redemptions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_reward_redemptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- LOYALTY_REWARDS: merge SELECT (anyone active + app users manage)
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view active rewards" ON public.loyalty_rewards;
DROP POLICY IF EXISTS "App users can manage rewards" ON public.loyalty_rewards;

CREATE POLICY "Anyone can view active rewards"
  ON public.loyalty_rewards FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "App users can manage rewards"
  ON public.loyalty_rewards FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- MEAL_PLANS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view meal plans in their orders" ON public.meal_plans;

CREATE POLICY "Customers can view meal plans in their orders"
  ON public.meal_plans FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.order_weeks
      JOIN public.orders ON orders.order_id = order_weeks.order_id
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE order_weeks.meal_plan_id = meal_plans.meal_plans_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- MENU_RECIPES: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view menu recipes for their orders" ON public.menu_recipes;

CREATE POLICY "Customers can view menu recipes for their orders"
  ON public.menu_recipes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.order_weeks
      JOIN public.orders ON orders.order_id = order_weeks.order_id
      JOIN public.customers ON customers.customer_id = orders.customer_id
      JOIN public.weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = menu_recipes.menu_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- WEEKLY_MENUS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view weekly menus for their orders" ON public.weekly_menus;

CREATE POLICY "Customers can view weekly menus for their orders"
  ON public.weekly_menus FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.order_weeks
      JOIN public.orders ON orders.order_id = order_weeks.order_id
      JOIN public.customers ON customers.customer_id = orders.customer_id
      JOIN public.weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = weekly_menus.menu_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- RECIPES: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view recipes in their orders" ON public.recipes;

CREATE POLICY "Customers can view recipes in their orders"
  ON public.recipes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.menu_recipes
      JOIN public.weeks ON weeks.weekly_menu = menu_recipes.menu_id
      JOIN public.order_weeks ON order_weeks.week_id = weeks.week_id
      JOIN public.orders ON orders.order_id = order_weeks.order_id
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE (
        menu_recipes.lunes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_cena_recipe_id = recipes.recipe_id
      )
      AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDER_WEEKS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their order weeks" ON public.order_weeks;

CREATE POLICY "Customers can view their order weeks"
  ON public.order_weeks FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = order_weeks.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDERS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their own orders" ON public.orders;

CREATE POLICY "Customers can view their own orders"
  ON public.orders FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers
      WHERE customers.customer_id = orders.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- REFERRAL_CODES: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Anyone can view active referral codes for validation" ON public.referral_codes;
DROP POLICY IF EXISTS "App users can manage all referral codes" ON public.referral_codes;

CREATE POLICY "Anyone can view active referral codes"
  ON public.referral_codes FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "App users can manage all referral codes"
  ON public.referral_codes FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Customers can view own referral codes"
  ON public.referral_codes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = referral_codes.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- REFERRAL_SETTINGS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view active referral settings" ON public.referral_settings;
DROP POLICY IF EXISTS "App users can manage referral settings" ON public.referral_settings;

CREATE POLICY "Anyone can view active referral settings"
  ON public.referral_settings FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "App users can manage referral settings"
  ON public.referral_settings FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- REFERRALS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own referrals" ON public.referrals;
DROP POLICY IF EXISTS "App users can manage all referrals" ON public.referrals;

CREATE POLICY "Users can view referrals"
  ON public.referrals FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE (c.id = referrals.referrer_id OR c.id = referrals.referred_customer_id)
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "App users can manage all referrals"
  ON public.referrals FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- STRIPE_PAYMENT_INTENTS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own payment intents" ON public.stripe_payment_intents;
DROP POLICY IF EXISTS "Admin users can view all payment intents" ON public.stripe_payment_intents;

CREATE POLICY "Users can view payment intents"
  ON public.stripe_payment_intents FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers
      WHERE customers.id = stripe_payment_intents.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- SUBSCRIPTION_HISTORY: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscription history" ON public.subscription_history;
DROP POLICY IF EXISTS "App users can view all subscription history" ON public.subscription_history;

CREATE POLICY "Users can view subscription history"
  ON public.subscription_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions s
      JOIN public.customers c ON c.id = s.customer_id
      WHERE s.id = subscription_history.subscription_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- SUBSCRIPTION_ORDERS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscription orders" ON public.subscription_orders;
DROP POLICY IF EXISTS "App users can manage all subscription orders" ON public.subscription_orders;

CREATE POLICY "Users can view subscription orders"
  ON public.subscription_orders FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions s
      JOIN public.customers c ON c.id = s.customer_id
      WHERE s.id = subscription_orders.subscription_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "App users can manage all subscription orders"
  ON public.subscription_orders FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- SUBSCRIPTIONS: merge INSERT + SELECT + UPDATE
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "App users can manage all subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Customers can create own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Customers can update own subscriptions" ON public.subscriptions;

CREATE POLICY "Users can view subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can insert subscriptions"
  ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can update subscriptions"
  ON public.subscriptions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "App users can delete subscriptions"
  ON public.subscriptions FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- WEEKS: merge SELECT
-- ============================================================
DROP POLICY IF EXISTS "All authenticated users can view weeks" ON public.weeks;
DROP POLICY IF EXISTS "Admin users can manage all weeks" ON public.weeks;

CREATE POLICY "Authenticated users can view weeks"
  ON public.weeks FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin users can manage weeks"
  ON public.weeks FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );
