/*
  # Fix Multiple Permissive Policies

  ## Summary
  Many tables have two SELECT policies for the `authenticated` role:
  - A public "Anyone can view" SELECT policy for {anon, authenticated}
  - An ALL policy for {authenticated} which also covers SELECT

  This creates multiple permissive SELECT policies for authenticated users.
  The fix is to replace the ALL policy with explicit INSERT/UPDATE/DELETE policies,
  so SELECT is only covered by one policy.

  For tables where two authenticated SELECT policies exist (admin ALL + customer SELECT),
  we merge them into a single SELECT policy with OR logic.

  ## Tables Fixed
  ### CMS Tables (ALL → INSERT+UPDATE+DELETE split)
  - cms_media
  - cms_modules
  - cms_pages
  - cms_settings

  ### Business Tables (admin ALL + customer SELECT → merged SELECT)
  - invoices
  - loyalty_rewards
  - meal_plans
  - menu_recipes
  - order_weeks
  - orders
  - recipes
  - weekly_menus
  - weeks
  - referral_codes
  - referral_settings
  - referrals
  - subscription_orders
*/

-- ============================================================
-- CMS MEDIA: Replace ALL with INSERT/UPDATE/DELETE
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage media" ON public.cms_media;

CREATE POLICY "Authenticated users can insert media"
  ON public.cms_media FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update media"
  ON public.cms_media FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete media"
  ON public.cms_media FOR DELETE TO authenticated
  USING (true);

-- ============================================================
-- CMS MODULES: Replace ALL with INSERT/UPDATE/DELETE
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage modules" ON public.cms_modules;

CREATE POLICY "Authenticated users can insert modules"
  ON public.cms_modules FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update modules"
  ON public.cms_modules FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete modules"
  ON public.cms_modules FOR DELETE TO authenticated
  USING (true);

-- ============================================================
-- CMS PAGES: Replace ALL with INSERT/UPDATE/DELETE
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage pages" ON public.cms_pages;

CREATE POLICY "Authenticated users can insert pages"
  ON public.cms_pages FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update pages"
  ON public.cms_pages FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete pages"
  ON public.cms_pages FOR DELETE TO authenticated
  USING (true);

-- ============================================================
-- CMS SETTINGS: Replace ALL with INSERT/UPDATE/DELETE
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON public.cms_settings;

CREATE POLICY "Authenticated users can insert settings"
  ON public.cms_settings FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update settings"
  ON public.cms_settings FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete settings"
  ON public.cms_settings FOR DELETE TO authenticated
  USING (true);

-- ============================================================
-- INVOICES: Merge admin ALL + customer SELECT into one SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all invoices" ON public.invoices;
DROP POLICY IF EXISTS "Customers can view their invoices" ON public.invoices;

CREATE POLICY "Users can view invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM orders
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = invoices.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert invoices"
  ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update invoices"
  ON public.invoices FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete invoices"
  ON public.invoices FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- LOYALTY REWARDS: app users ALL + anon/auth SELECT → split
-- ============================================================
DROP POLICY IF EXISTS "App users can manage rewards" ON public.loyalty_rewards;

CREATE POLICY "App users can insert rewards"
  ON public.loyalty_rewards FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update rewards"
  ON public.loyalty_rewards FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete rewards"
  ON public.loyalty_rewards FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- MEAL PLANS: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all meal plans" ON public.meal_plans;
DROP POLICY IF EXISTS "Customers can view meal plans in their orders" ON public.meal_plans;

CREATE POLICY "Users can view meal plans"
  ON public.meal_plans FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE order_weeks.meal_plan_id = meal_plans.meal_plans_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert meal plans"
  ON public.meal_plans FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update meal plans"
  ON public.meal_plans FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete meal plans"
  ON public.meal_plans FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- MENU RECIPES: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all menu recipes" ON public.menu_recipes;
DROP POLICY IF EXISTS "Customers can view menu recipes for their orders" ON public.menu_recipes;

CREATE POLICY "Users can view menu recipes"
  ON public.menu_recipes FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      JOIN weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = menu_recipes.menu_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert menu recipes"
  ON public.menu_recipes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update menu recipes"
  ON public.menu_recipes FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete menu recipes"
  ON public.menu_recipes FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDER WEEKS: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all order weeks" ON public.order_weeks;
DROP POLICY IF EXISTS "Customers can view their order weeks" ON public.order_weeks;

CREATE POLICY "Users can view order weeks"
  ON public.order_weeks FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM orders
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = order_weeks.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert order weeks"
  ON public.order_weeks FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update order weeks"
  ON public.order_weeks FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete order weeks"
  ON public.order_weeks FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDERS: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can view their own orders" ON public.orders;

CREATE POLICY "Users can view orders"
  ON public.orders FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM customers
      WHERE customers.customer_id = orders.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert orders"
  ON public.orders FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete orders"
  ON public.orders FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- RECIPES: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all recipes" ON public.recipes;
DROP POLICY IF EXISTS "Customers can view recipes in their orders" ON public.recipes;

CREATE POLICY "Users can view recipes"
  ON public.recipes FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM menu_recipes
      JOIN weeks ON weeks.weekly_menu = menu_recipes.menu_id
      JOIN order_weeks ON order_weeks.week_id = weeks.week_id
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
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
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert recipes"
  ON public.recipes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update recipes"
  ON public.recipes FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete recipes"
  ON public.recipes FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- WEEKLY MENUS: Merge admin ALL + customer SELECT
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all weekly menus" ON public.weekly_menus;
DROP POLICY IF EXISTS "Customers can view weekly menus for their orders" ON public.weekly_menus;

CREATE POLICY "Users can view weekly menus"
  ON public.weekly_menus FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      JOIN weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = weekly_menus.menu_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    ))
  );

CREATE POLICY "Admin users can insert weekly menus"
  ON public.weekly_menus FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update weekly menus"
  ON public.weekly_menus FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete weekly menus"
  ON public.weekly_menus FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- WEEKS: Admin ALL + authenticated SELECT true → merge
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage weeks" ON public.weeks;
DROP POLICY IF EXISTS "Authenticated users can view weeks" ON public.weeks;

CREATE POLICY "Authenticated users can view weeks"
  ON public.weeks FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admin users can insert weeks"
  ON public.weeks FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update weeks"
  ON public.weeks FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete weeks"
  ON public.weeks FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- REFERRAL CODES: app users ALL + anon/auth active SELECT + customer own SELECT → split
-- ============================================================
DROP POLICY IF EXISTS "App users can manage all referral codes" ON public.referral_codes;

CREATE POLICY "App users can insert referral codes"
  ON public.referral_codes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update referral codes"
  ON public.referral_codes FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete referral codes"
  ON public.referral_codes FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- REFERRAL SETTINGS: app users ALL + anon/auth active SELECT → split
-- ============================================================
DROP POLICY IF EXISTS "App users can manage referral settings" ON public.referral_settings;

CREATE POLICY "App users can insert referral settings"
  ON public.referral_settings FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update referral settings"
  ON public.referral_settings FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete referral settings"
  ON public.referral_settings FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- REFERRALS: app users ALL + combined customer/app SELECT → split
-- ============================================================
DROP POLICY IF EXISTS "App users can manage all referrals" ON public.referrals;
DROP POLICY IF EXISTS "Users can view referrals" ON public.referrals;

CREATE POLICY "Users can view referrals"
  ON public.referrals FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM customers c
      WHERE (c.id = referrals.referrer_id OR c.id = referrals.referred_customer_id)
        AND c.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    ))
  );

CREATE POLICY "App users can insert referrals"
  ON public.referrals FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update referrals"
  ON public.referrals FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete referrals"
  ON public.referrals FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- SUBSCRIPTION ORDERS: app users ALL + combined SELECT → split
-- ============================================================
DROP POLICY IF EXISTS "App users can manage all subscription orders" ON public.subscription_orders;
DROP POLICY IF EXISTS "Users can view subscription orders" ON public.subscription_orders;

CREATE POLICY "Users can view subscription orders"
  ON public.subscription_orders FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM subscriptions s
      JOIN customers c ON c.id = s.customer_id
      WHERE s.id = subscription_orders.subscription_id
        AND c.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    ))
  );

CREATE POLICY "App users can insert subscription orders"
  ON public.subscription_orders FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update subscription orders"
  ON public.subscription_orders FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete subscription orders"
  ON public.subscription_orders FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );
