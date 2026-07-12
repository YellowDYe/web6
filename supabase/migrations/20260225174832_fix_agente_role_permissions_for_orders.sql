/*
  # Fix AGENTE Role Permissions for Order Creation

  ## Problem
  The "AGENTE" (Sales Agent) role was excluded from all write policies on orders-related
  tables, and from the SELECT policies that use a role-based check. This caused:

  1. The week selector dropdown showing empty results — because `weekService.getWeeks()`
     does `weekly_menus!inner(menu_name)` and AGENTE cannot read `weekly_menus`, so
     Postgres rejects the inner join and returns zero rows.
  2. AGENTE users unable to create orders (INSERT blocked on `orders` and `order_weeks`).
  3. AGENTE users unable to read or edit existing orders.
  4. AGENTE users unable to see meal plans or menu recipes needed for the order form.

  ## Changes
  All changes add 'AGENTE' to the allowed role arrays in PERMISSIVE policies.
  No existing policies are dropped — they are replaced with updated versions.

  ### Tables modified
  - `weekly_menus`  — SELECT: add AGENTE
  - `orders`        — SELECT, INSERT, UPDATE: add AGENTE
  - `order_weeks`   — SELECT, INSERT, UPDATE: add AGENTE
  - `meal_plans`    — SELECT: add AGENTE
  - `menu_recipes`  — SELECT: add AGENTE

  ### Security notes
  - AGENTE is intentionally NOT added to DELETE policies (only ADMIN/MANAGER/STAFF can delete)
  - AGENTE is intentionally NOT added to INSERT/UPDATE for weekly_menus, meal_plans,
    menu_recipes, weeks — those are catalog tables only admins should manage
*/

-- ============================================================
-- weekly_menus: allow AGENTE to SELECT (needed for week dropdown join)
-- ============================================================
DROP POLICY IF EXISTS "Users can view weekly menus" ON weekly_menus;
CREATE POLICY "Users can view weekly menus"
  ON weekly_menus
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1
      FROM (((order_weeks
        JOIN orders ON (orders.order_id = order_weeks.order_id))
        JOIN customers ON (customers.customer_id = orders.customer_id))
        JOIN weeks ON (weeks.week_id = order_weeks.week_id))
      WHERE (weeks.weekly_menu = weekly_menus.menu_id)
        AND (customers.auth_user_id = (SELECT auth.uid()))
    ))
    OR (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    ))
  );

-- ============================================================
-- orders: allow AGENTE to SELECT, INSERT, UPDATE
-- ============================================================
DROP POLICY IF EXISTS "Users can view orders" ON orders;
CREATE POLICY "Users can view orders"
  ON orders
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM customers
      WHERE customers.customer_id = orders.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    ))
  );

DROP POLICY IF EXISTS "Admin users can insert orders" ON orders;
CREATE POLICY "Admin users can insert orders"
  ON orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can update orders" ON orders;
CREATE POLICY "Admin users can update orders"
  ON orders
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- order_weeks: allow AGENTE to SELECT, INSERT, UPDATE
-- ============================================================
DROP POLICY IF EXISTS "Users can view order weeks" ON order_weeks;
CREATE POLICY "Users can view order weeks"
  ON order_weeks
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM (orders JOIN customers ON customers.customer_id = orders.customer_id)
      WHERE orders.order_id = order_weeks.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    ))
    OR (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    ))
  );

DROP POLICY IF EXISTS "Admin users can insert order weeks" ON order_weeks;
CREATE POLICY "Admin users can insert order weeks"
  ON order_weeks
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can update order weeks" ON order_weeks;
CREATE POLICY "Admin users can update order weeks"
  ON order_weeks
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- meal_plans: allow AGENTE to SELECT (needed for order form)
-- ============================================================
DROP POLICY IF EXISTS "Users can view meal plans" ON meal_plans;
CREATE POLICY "Users can view meal plans"
  ON meal_plans
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1
      FROM ((order_weeks
        JOIN orders ON (orders.order_id = order_weeks.order_id))
        JOIN customers ON (customers.customer_id = orders.customer_id))
      WHERE (order_weeks.meal_plan_id = meal_plans.meal_plans_id)
        AND (customers.auth_user_id = (SELECT auth.uid()))
    ))
    OR (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    ))
  );

-- ============================================================
-- menu_recipes: allow AGENTE to SELECT (needed for menu planning grid)
-- ============================================================
DROP POLICY IF EXISTS "Users can view menu recipes" ON menu_recipes;
CREATE POLICY "Users can view menu recipes"
  ON menu_recipes
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1
      FROM (((order_weeks
        JOIN orders ON (orders.order_id = order_weeks.order_id))
        JOIN customers ON (customers.customer_id = orders.customer_id))
        JOIN weeks ON (weeks.week_id = order_weeks.week_id))
      WHERE (weeks.weekly_menu = menu_recipes.menu_id)
        AND (customers.auth_user_id = (SELECT auth.uid()))
    ))
    OR (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    ))
  );
