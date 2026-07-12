/*
  # Fix Invoice RLS Policies - Add AGENTE Role

  ## Summary
  The AGENTE (Sales Agent) role was missing from all invoice RLS policies,
  causing errors when agents tried to create or edit orders (which auto-generate
  invoices). This migration adds AGENTE to all four invoice policies.

  ## Changes

  ### Modified Policies on `invoices` table
  - INSERT: Added AGENTE to allowed roles
  - UPDATE: Added AGENTE to allowed roles (both USING and WITH CHECK)
  - DELETE: Added AGENTE to allowed roles
  - SELECT: Added AGENTE to staff roles check (customers still see their own invoices)

  ### Affected Roles
  All four operations now allow: ADMIN, MANAGER, STAFF, AGENTE
*/

-- DROP and recreate all four invoice policies with AGENTE included

DROP POLICY IF EXISTS "Admin users can insert invoices" ON invoices;
DROP POLICY IF EXISTS "Admin users can update invoices" ON invoices;
DROP POLICY IF EXISTS "Admin users can delete invoices" ON invoices;
DROP POLICY IF EXISTS "Users can view invoices" ON invoices;

CREATE POLICY "Admin users can insert invoices"
  ON invoices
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

CREATE POLICY "Admin users can update invoices"
  ON invoices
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

CREATE POLICY "Admin users can delete invoices"
  ON invoices
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Users can view invoices"
  ON invoices
  FOR SELECT
  TO authenticated
  USING (
    (
      EXISTS (
        SELECT 1 FROM orders
        JOIN customers ON customers.customer_id = orders.customer_id
        WHERE orders.order_id = invoices.order_id
          AND customers.auth_user_id = (SELECT auth.uid())
      )
    )
    OR
    (
      EXISTS (
        SELECT 1 FROM app_users
        WHERE app_users.auth_user_id = (SELECT auth.uid())
          AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text])
          AND app_users.is_active = true
      )
    )
  );
