/*
  # Add Admin Policies for Orders and Invoices Tables

  ## Problem
  The previous fix (migration 20251213200426) added admin policies for related tables
  (weeks, order_weeks, meal_plans, etc.) but missed the main orders and invoices tables.
  This causes admin users to be unable to view any orders, including newer orders created
  after RLS was enabled.

  ## Solution
  Add admin-specific RLS policies for orders and invoices tables that allow users with
  admin roles (ADMIN, MANAGER, STAFF) to view and manage all orders and invoices.

  ## Changes
  
  1. **Orders Table**
     - Add policy: Admin users can manage all orders
  
  2. **Invoices Table**
     - Add policy: Admin users can manage all invoices

  ## Security Notes
  - Admin policies check the user's role_id in app_users table
  - Policies apply to users with ADMIN, MANAGER, or STAFF roles
  - Customer policies remain unchanged and continue to work
  - RLS remains enabled on all tables
*/

-- Policy: Admin users can manage all orders
CREATE POLICY "Admin users can manage all orders"
  ON orders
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

-- Policy: Admin users can manage all invoices
CREATE POLICY "Admin users can manage all invoices"
  ON invoices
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
