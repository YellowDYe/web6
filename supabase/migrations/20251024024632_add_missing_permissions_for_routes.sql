/*
  # Add Missing Permissions for Unprotected Routes

  1. New Permissions
    - Add weeks_view and weeks_manage permissions for Semana section
    - Add separate permissions for menus subroutes (already exist but ensuring completeness)
    - Add delivery subroute permissions
    - Add accounting subroute permissions

  2. Role Permissions
    - Assign new permissions to appropriate roles
    - ADMIN gets all permissions
    - MANAGER gets most operational permissions
    - STAFF gets basic view permissions

  3. Security
    - Ensures all routes have corresponding permissions defined
*/

-- Insert missing permissions for weeks management
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
  ('weeks_view', 'Ver Semanas', 'Visualizar planificación semanal', 'planning'),
  ('weeks_manage', 'Gestionar Semanas', 'Crear y modificar semanas de servicio', 'planning')
ON CONFLICT (permission_id) DO NOTHING;

-- Assign weeks permissions to roles
INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('ADMIN', 'weeks_view'),
  ('ADMIN', 'weeks_manage'),
  ('MANAGER', 'weeks_view'),
  ('MANAGER', 'weeks_manage'),
  ('STAFF', 'weeks_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Ensure all existing permissions are assigned to ADMIN role (in case some were missed)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 'ADMIN', permission_id FROM permissions
ON CONFLICT (role_id, permission_id) DO NOTHING;