/*
  # Fix RLS always-true policies on woocommerce_payment_mappings

  ## Problem
  Three policies (DELETE, INSERT, UPDATE) use bare `true` as their conditions,
  meaning any authenticated user can modify payment mappings. They should only
  be accessible to admin/staff users (authenticated users whose role is in
  app_users with an active session).

  ## Changes
  - Drop the three permissive always-true policies
  - Recreate DELETE, INSERT, UPDATE policies that check the caller is an
    authenticated user present in app_users (i.e. an admin/staff member)
  - The existing SELECT policy (also `true`) is tightened the same way

  ## Security
  - Only users who have a valid app_users record (admin/staff) can read or
    modify payment mappings; anonymous and customer-only sessions are blocked
*/

-- Drop the always-true policies
DROP POLICY IF EXISTS "Authenticated users can delete payment mappings" ON woocommerce_payment_mappings;
DROP POLICY IF EXISTS "Authenticated users can insert payment mappings" ON woocommerce_payment_mappings;
DROP POLICY IF EXISTS "Authenticated users can update payment mappings" ON woocommerce_payment_mappings;
DROP POLICY IF EXISTS "Authenticated users can select payment mappings" ON woocommerce_payment_mappings;

-- Recreate with proper ownership check (must be an app_users member = admin/staff)
CREATE POLICY "App users can select payment mappings"
  ON woocommerce_payment_mappings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );

CREATE POLICY "App users can insert payment mappings"
  ON woocommerce_payment_mappings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );

CREATE POLICY "App users can update payment mappings"
  ON woocommerce_payment_mappings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );

CREATE POLICY "App users can delete payment mappings"
  ON woocommerce_payment_mappings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );
