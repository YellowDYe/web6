/*
  # Fix Admin RLS Policies for Order-Related Tables

  ## Problem
  The customer RLS policies added in migration 20251212150645 are blocking admin users
  from viewing weeks, meal_plans, recipes, weekly_menus, menu_recipes, and order_weeks.
  
  Admin users don't have customer records, so they fail the customer-specific checks.

  ## Solution
  Add admin-specific RLS policies that allow users with admin roles (ADMIN, MANAGER, STAFF)
  to view and manage all data. These policies will work alongside the existing customer policies.

  ## Changes
  
  1. **Weeks Table**
     - Add policy: Admin users can manage all weeks
  
  2. **Order Weeks Table**
     - Add policy: Admin users can manage all order weeks
  
  3. **Meal Plans Table**
     - Add policy: Admin users can manage all meal plans
  
  4. **Recipes Table**
     - Add policy: Admin users can manage all recipes
  
  5. **Weekly Menus Table**
     - Add policy: Admin users can manage all weekly menus
  
  6. **Menu Recipes Table**
     - Add policy: Admin users can manage all menu recipes

  ## Security Notes
  - Admin policies check the user's role_id in app_users table
  - Policies apply to users with ADMIN, MANAGER, or STAFF roles
  - Customer policies remain unchanged and continue to work
  - RLS remains enabled on all tables
*/

-- Policy: Admin users can manage all weeks
CREATE POLICY "Admin users can manage all weeks"
  ON weeks
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );

-- Policy: Admin users can manage all order weeks
CREATE POLICY "Admin users can manage all order weeks"
  ON order_weeks
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );

-- Policy: Admin users can manage all meal plans
CREATE POLICY "Admin users can manage all meal plans"
  ON meal_plans
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );

-- Policy: Admin users can manage all recipes
CREATE POLICY "Admin users can manage all recipes"
  ON recipes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );

-- Policy: Admin users can manage all weekly menus
CREATE POLICY "Admin users can manage all weekly menus"
  ON weekly_menus
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );

-- Policy: Admin users can manage all menu recipes
CREATE POLICY "Admin users can manage all menu recipes"
  ON menu_recipes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER', 'STAFF')
      AND app_users.is_active = true
    )
  );
