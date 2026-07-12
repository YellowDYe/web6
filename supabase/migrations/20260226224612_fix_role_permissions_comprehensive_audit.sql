/*
  # Fix Role Permissions - Comprehensive Audit

  ## Summary
  This migration fixes all role permission gaps identified in the security audit.

  ## Issues Fixed

  ### 1. DELIVERY Role - Completely Non-Functional
  - Had ZERO permissions assigned in role_permissions
  - Adds: dashboard_view, orders_view, customers_view, delivery_view, delivery_manage, weeks_view

  ### 2. AGENTE Role - Missing Required Permissions
  - Missing products_view (breaks order form - can't load meal plans, taxes, delivery options)
  - Missing analytics_view (had access to analytics pages but permission not assigned)
  - Missing coupons_view (needed to validate/apply coupons during order creation)

  ### 3. STAFF Role - Missing Several Permissions
  - Missing orders_delete (DB RLS already allows it but UI was blocking it)
  - Missing weeks_view and weeks_manage (DB RLS already allows these operations for STAFF)
  - Missing products_view (needed to load meal plans in order form)
  - Missing analytics_view
  - Missing delivery_manage (to manage delivery operations, they already have delivery_view)

  ### 4. RLS Policy Gaps - Inconsistent Role Arrays
  - order_weeks DELETE: added AGENTE (already has orders_delete permission)
  - weeks INSERT/UPDATE/DELETE: added AGENTE (already has weeks_manage permission)
  - meal_plans INSERT/UPDATE/DELETE: added AGENTE (needed for order creation flow)
  - orders, order_weeks, customers, invoices, weekly_menus, menu_recipes, meal_plans SELECT: added DELIVERY

  ### 5. RLNaN Orphaned Role Cleanup
  - No users assigned to this role (verified)
  - Removes the corrupted/orphaned role and its permission entries
*/

-- ============================================================
-- 1. DELIVERY ROLE: Add all required permissions
-- ============================================================
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('DELIVERY', 'dashboard_view'),
  ('DELIVERY', 'orders_view'),
  ('DELIVERY', 'customers_view'),
  ('DELIVERY', 'delivery_view'),
  ('DELIVERY', 'delivery_manage'),
  ('DELIVERY', 'weeks_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ============================================================
-- 2. AGENTE ROLE: Add missing permissions
-- ============================================================
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('AGENTE', 'products_view'),
  ('AGENTE', 'analytics_view'),
  ('AGENTE', 'coupons_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ============================================================
-- 3. STAFF ROLE: Add missing permissions
-- ============================================================
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('STAFF', 'orders_delete'),
  ('STAFF', 'weeks_view'),
  ('STAFF', 'weeks_manage'),
  ('STAFF', 'products_view'),
  ('STAFF', 'analytics_view'),
  ('STAFF', 'delivery_manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ============================================================
-- 4. RLS POLICIES: Fix order_weeks DELETE to include AGENTE
-- ============================================================
DROP POLICY IF EXISTS "Admin users can delete order weeks" ON order_weeks;
CREATE POLICY "Admin users can delete order weeks"
  ON order_weeks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 5. RLS POLICIES: Fix weeks INSERT/UPDATE/DELETE to include AGENTE
-- ============================================================
DROP POLICY IF EXISTS "Admin users can insert weeks" ON weeks;
CREATE POLICY "Admin users can insert weeks"
  ON weeks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can update weeks" ON weeks;
CREATE POLICY "Admin users can update weeks"
  ON weeks FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can delete weeks" ON weeks;
CREATE POLICY "Admin users can delete weeks"
  ON weeks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 6. RLS POLICIES: Fix meal_plans to include AGENTE for write ops
-- ============================================================
DROP POLICY IF EXISTS "Admin users can insert meal plans" ON meal_plans;
CREATE POLICY "Admin users can insert meal plans"
  ON meal_plans FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can update meal plans" ON meal_plans;
CREATE POLICY "Admin users can update meal plans"
  ON meal_plans FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can delete meal plans" ON meal_plans;
CREATE POLICY "Admin users can delete meal plans"
  ON meal_plans FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE'])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 7. RLS POLICIES: Add DELIVERY to SELECT on core tables
-- ============================================================

-- orders SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view orders" ON orders;
CREATE POLICY "Users can view orders"
  ON orders FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- order_weeks SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view order weeks" ON order_weeks;
CREATE POLICY "Users can view order weeks"
  ON order_weeks FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- customers SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can select customers" ON customers;
CREATE POLICY "Users can select customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    (auth_user_id = (SELECT auth.uid()))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- invoices SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view invoices" ON invoices;
CREATE POLICY "Users can view invoices"
  ON invoices FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- weekly_menus SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view weekly menus" ON weekly_menus;
CREATE POLICY "Users can view weekly menus"
  ON weekly_menus FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- menu_recipes SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view menu recipes" ON menu_recipes;
CREATE POLICY "Users can view menu recipes"
  ON menu_recipes FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- meal_plans SELECT: add DELIVERY
DROP POLICY IF EXISTS "Users can view meal plans" ON meal_plans;
CREATE POLICY "Users can view meal plans"
  ON meal_plans FOR SELECT
  TO authenticated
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
        AND app_users.role_id = ANY(ARRAY['ADMIN','MANAGER','STAFF','AGENTE','DELIVERY'])
        AND app_users.is_active = true
    ))
  );

-- ============================================================
-- 8. Cleanup: Remove orphaned RLNaN role (verified: no users)
-- ============================================================
DELETE FROM role_permissions WHERE role_id = 'RLNaN';
DELETE FROM user_roles WHERE role_id = 'RLNaN';
