/*
  # Add CRM Permissions

  ## Changes
  - Adds `crm_view` and `crm_manage` permissions for the CRM section
  - Assigns both permissions to ADMIN and MANAGER roles
  - Assigns crm_view to STAFF role

  ## Security
  - Follows existing permission convention: `module_view` + `module_manage`
*/

INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
  ('crm_view', 'Ver CRM', 'Visualizar campañas y cohorts del CRM', 'marketing'),
  ('crm_manage', 'Gestionar CRM', 'Crear y ejecutar campañas de CRM', 'marketing')
ON CONFLICT (permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('ADMIN', 'crm_view'),
  ('ADMIN', 'crm_manage'),
  ('MANAGER', 'crm_view'),
  ('MANAGER', 'crm_manage'),
  ('STAFF', 'crm_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;
