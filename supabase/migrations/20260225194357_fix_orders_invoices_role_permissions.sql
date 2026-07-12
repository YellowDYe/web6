/*
  # Fix Orders and Invoices Permissions for AGENTE and MANAGER roles

  ## Summary
  Two types of fixes are applied:

  1. **Orders DELETE RLS Policy** - Add AGENTE to the allowed roles so agents
     can delete orders at the database level (they already have the permission
     in role_permissions but the RLS policy was blocking them).

  2. **Accounting Permissions for MANAGER and AGENTE** - Both roles were missing
     accounting_view and accounting_manage permissions, preventing them from
     accessing the invoices section in the UI.

  ## Changes

  ### RLS Policy Changes
  - `orders` table DELETE policy: add 'AGENTE' to the allowed roles array

  ### role_permissions Changes
  - MANAGER role: add accounting_view, accounting_manage
  - AGENTE role: add accounting_view, accounting_manage
*/

-- 1. Fix orders DELETE policy to include AGENTE
DROP POLICY IF EXISTS "Admin users can delete orders" ON orders;

CREATE POLICY "Admin users can delete orders"
  ON orders
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN', 'MANAGER', 'AGENTE', 'STAFF'])
        AND app_users.is_active = true
    )
  );

-- 2. Add accounting permissions to MANAGER role
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('MANAGER', 'accounting_view'),
  ('MANAGER', 'accounting_manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 3. Add accounting permissions to AGENTE role
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('AGENTE', 'accounting_view'),
  ('AGENTE', 'accounting_manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;
