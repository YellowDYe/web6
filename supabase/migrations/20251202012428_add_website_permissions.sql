/*
  # Add Website Management Permissions

  1. New Permissions
    - `website_view` - Access to website admin section
    - `website_manage` - Manage pages and content modules
    - `website_admin` - Full control including settings

  2. Changes
    - Add three new permissions to permissions table
    - Assign all permissions to ADMIN role
    - Category: "website" for grouping
*/

-- Add website permissions
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
  ('website_view', 'Ver Sitio Web', 'Acceso a la sección de administración del sitio web', 'website'),
  ('website_manage', 'Gestionar Contenido', 'Gestionar páginas y módulos de contenido del sitio web', 'website'),
  ('website_admin', 'Administrar Sitio Web', 'Control completo del sitio web incluyendo configuración', 'website')
ON CONFLICT (permission_id) DO NOTHING;

-- Assign website permissions to ADMIN role
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('ADMIN', 'website_view'),
  ('ADMIN', 'website_manage'),
  ('ADMIN', 'website_admin')
ON CONFLICT (role_id, permission_id) DO NOTHING;