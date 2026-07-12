/*
  # Fix Auth RLS Initialization Plan - Remaining Policies

  Replaces bare auth.uid() calls with (select auth.uid()) in all remaining
  RLS policies. This prevents per-row re-evaluation of auth functions.

  Tables fixed:
  - email_configuration
  - meal_plans (2 policies)
  - weekly_menus (2 policies)
  - menu_recipes (2 policies)
  - recipes (2 policies)
  - loyalty_accounts (2 policies)
  - loyalty_point_transactions (2 policies)
  - loyalty_rewards (1 policy)
  - loyalty_reward_redemptions (2 policies)
  - subscriptions (4 policies)
  - subscription_orders (2 policies)
  - subscription_history (2 policies)
  - referral_codes (2 policies)
  - referrals (2 policies)
  - referral_settings (1 policy)
*/

-- ============================================================
-- EMAIL_CONFIGURATION
-- ============================================================
DROP POLICY IF EXISTS "Users with admin.email.config permission can manage email confi" ON public.email_configuration;
CREATE POLICY "Users with admin.email.config permission can manage email confi"
  ON public.email_configuration FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'admin.email.config'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'admin.email.config'
    )
  );

-- ============================================================
-- MEAL_PLANS
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all meal plans" ON public.meal_plans;
CREATE POLICY "Admin users can manage all meal plans"
  ON public.meal_plans FOR ALL TO authenticated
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
  );

-- ============================================================
-- WEEKLY_MENUS
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all weekly menus" ON public.weekly_menus;
CREATE POLICY "Admin users can manage all weekly menus"
  ON public.weekly_menus FOR ALL TO authenticated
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
  );

-- ============================================================
-- MENU_RECIPES
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all menu recipes" ON public.menu_recipes;
CREATE POLICY "Admin users can manage all menu recipes"
  ON public.menu_recipes FOR ALL TO authenticated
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
  );

-- ============================================================
-- RECIPES
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all recipes" ON public.recipes;
CREATE POLICY "Admin users can manage all recipes"
  ON public.recipes FOR ALL TO authenticated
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
  );

-- ============================================================
-- LOYALTY_ACCOUNTS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own loyalty account" ON public.loyalty_accounts;
CREATE POLICY "Customers can view own loyalty account"
  ON public.loyalty_accounts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_accounts.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can view all loyalty accounts" ON public.loyalty_accounts;
CREATE POLICY "App users can view all loyalty accounts"
  ON public.loyalty_accounts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- LOYALTY_POINT_TRANSACTIONS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own point transactions" ON public.loyalty_point_transactions;
CREATE POLICY "Customers can view own point transactions"
  ON public.loyalty_point_transactions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_point_transactions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can view all point transactions" ON public.loyalty_point_transactions;
CREATE POLICY "App users can view all point transactions"
  ON public.loyalty_point_transactions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- LOYALTY_REWARDS
-- ============================================================
DROP POLICY IF EXISTS "App users can manage rewards" ON public.loyalty_rewards;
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
-- LOYALTY_REWARD_REDEMPTIONS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own redemptions" ON public.loyalty_reward_redemptions;
CREATE POLICY "Customers can view own redemptions"
  ON public.loyalty_reward_redemptions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = loyalty_reward_redemptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can view all redemptions" ON public.loyalty_reward_redemptions;
CREATE POLICY "App users can view all redemptions"
  ON public.loyalty_reward_redemptions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscriptions" ON public.subscriptions;
CREATE POLICY "Customers can view own subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Customers can create own subscriptions" ON public.subscriptions;
CREATE POLICY "Customers can create own subscriptions"
  ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Customers can update own subscriptions" ON public.subscriptions;
CREATE POLICY "Customers can update own subscriptions"
  ON public.subscriptions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = subscriptions.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can manage all subscriptions" ON public.subscriptions;
CREATE POLICY "App users can manage all subscriptions"
  ON public.subscriptions FOR ALL TO authenticated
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
-- SUBSCRIPTION_ORDERS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscription orders" ON public.subscription_orders;
CREATE POLICY "Customers can view own subscription orders"
  ON public.subscription_orders FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions s
      JOIN public.customers c ON c.id = s.customer_id
      WHERE s.id = subscription_orders.subscription_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can manage all subscription orders" ON public.subscription_orders;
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
-- SUBSCRIPTION_HISTORY
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own subscription history" ON public.subscription_history;
CREATE POLICY "Customers can view own subscription history"
  ON public.subscription_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions s
      JOIN public.customers c ON c.id = s.customer_id
      WHERE s.id = subscription_history.subscription_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can view all subscription history" ON public.subscription_history;
CREATE POLICY "App users can view all subscription history"
  ON public.subscription_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- REFERRAL_CODES
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own referral codes" ON public.referral_codes;
CREATE POLICY "Customers can view own referral codes"
  ON public.referral_codes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = referral_codes.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can manage all referral codes" ON public.referral_codes;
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

-- ============================================================
-- REFERRALS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own referrals" ON public.referrals;
CREATE POLICY "Customers can view own referrals"
  ON public.referrals FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE (c.id = referrals.referrer_id OR c.id = referrals.referred_customer_id)
        AND c.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "App users can manage all referrals" ON public.referrals;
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
-- REFERRAL_SETTINGS
-- ============================================================
DROP POLICY IF EXISTS "App users can manage referral settings" ON public.referral_settings;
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
