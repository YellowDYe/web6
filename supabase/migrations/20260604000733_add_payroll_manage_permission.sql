/*
  # Add Payroll Permission

  1. Changes
    - Inserts 'payroll_manage' permission into the permissions table
    - Grants it to the admin role

  2. Notes
    - Single permission for the entire payroll module as requested
*/

INSERT INTO permissions (id, permission_id, permission_name, permission_description, permission_category)
VALUES (
  gen_random_uuid(),
  'payroll_manage',
  'Gestionar Nómina',
  'Acceso completo al módulo de nómina: cálculos, CFDI, IMSS, SIPARE',
  'payroll'
)
ON CONFLICT (permission_id) DO NOTHING;

-- Grant to admin role
DO $$
DECLARE
  v_admin_role_id text;
  v_perm_id text;
BEGIN
  SELECT role_id INTO v_admin_role_id FROM role_permissions LIMIT 1;
  IF v_admin_role_id IS NOT NULL THEN
    v_perm_id := 'payroll_manage';
    INSERT INTO role_permissions (id, role_id, permission_id)
    VALUES (gen_random_uuid(), v_admin_role_id, v_perm_id)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
