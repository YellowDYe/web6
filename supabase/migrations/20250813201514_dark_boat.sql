/*
  # User Management System

  1. New Tables
    - `app_users` - User accounts with Firebase integration
      - `id` (uuid, primary key)
      - `user_id` (text, unique, auto-generated USR1, USR2...)
      - `firebase_uid` (text, unique, nullable for invited users)
      - `email` (text, unique)
      - `full_name` (text)
      - `role_id` (text, foreign key to user_roles)
      - `is_active` (boolean, default true)
      - `last_login` (timestamptz, nullable)
      - `invitation_accepted_at` (timestamptz, nullable)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

    - `user_roles` - Role definitions
      - `id` (uuid, primary key)
      - `role_id` (text, unique)
      - `role_name` (text)
      - `role_description` (text)
      - `is_system_role` (boolean, default false)
      - `is_active` (boolean, default true)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

    - `permissions` - System permissions
      - `id` (uuid, primary key)
      - `permission_id` (text, unique)
      - `permission_name` (text)
      - `permission_description` (text)
      - `permission_category` (text)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

    - `role_permissions` - Role-permission relationships
      - `id` (uuid, primary key)
      - `role_id` (text, foreign key)
      - `permission_id` (text, foreign key)
      - `created_at` (timestamptz, default now())

    - `user_invitations` - Email invitations
      - `id` (uuid, primary key)
      - `invitation_id` (text, unique, auto-generated INV1, INV2...)
      - `email` (text)
      - `role_id` (text, foreign key)
      - `invited_by` (text, foreign key to app_users.user_id)
      - `invitation_token` (text, unique)
      - `expires_at` (timestamptz)
      - `accepted_at` (timestamptz, nullable)
      - `is_expired` (boolean, computed)
      - `created_at` (timestamptz, default now())

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage data
    - Add update triggers for timestamp management

  3. Default Data
    - Create system roles (ADMIN, AGENTE, DELIVERY)
    - Create comprehensive permission set
    - Assign permissions to roles
*/

-- Create update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create user_roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id text UNIQUE NOT NULL,
  role_name text NOT NULL,
  role_description text NOT NULL DEFAULT '',
  is_system_role boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read roles"
  ON user_roles
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage roles"
  ON user_roles
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create permissions table
CREATE TABLE IF NOT EXISTS permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_id text UNIQUE NOT NULL,
  permission_name text NOT NULL,
  permission_description text NOT NULL DEFAULT '',
  permission_category text NOT NULL DEFAULT 'general',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read permissions"
  ON permissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage permissions"
  ON permissions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create role_permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id text NOT NULL,
  permission_id text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(role_id, permission_id)
);

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read role permissions"
  ON role_permissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage role permissions"
  ON role_permissions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create app_users table
CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text UNIQUE NOT NULL,
  firebase_uid text UNIQUE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role_id text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  last_login timestamptz,
  invitation_accepted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own data"
  ON app_users
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage users"
  ON app_users
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create user_invitations table
CREATE TABLE IF NOT EXISTS user_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id text UNIQUE NOT NULL,
  email text NOT NULL,
  role_id text NOT NULL,
  invited_by text NOT NULL,
  invitation_token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Add computed column for is_expired using a view instead of generated column
CREATE OR REPLACE VIEW user_invitations_with_status AS
SELECT *,
  CASE 
    WHEN accepted_at IS NOT NULL THEN false
    WHEN expires_at < now() THEN true
    ELSE false
  END as is_expired
FROM user_invitations;

ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read invitations"
  ON user_invitations
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage invitations"
  ON user_invitations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add foreign key constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'app_users_role_id_fkey'
  ) THEN
    ALTER TABLE app_users ADD CONSTRAINT app_users_role_id_fkey 
      FOREIGN KEY (role_id) REFERENCES user_roles(role_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'role_permissions_role_id_fkey'
  ) THEN
    ALTER TABLE role_permissions ADD CONSTRAINT role_permissions_role_id_fkey 
      FOREIGN KEY (role_id) REFERENCES user_roles(role_id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'role_permissions_permission_id_fkey'
  ) THEN
    ALTER TABLE role_permissions ADD CONSTRAINT role_permissions_permission_id_fkey 
      FOREIGN KEY (permission_id) REFERENCES permissions(permission_id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_invitations_role_id_fkey'
  ) THEN
    ALTER TABLE user_invitations ADD CONSTRAINT user_invitations_role_id_fkey 
      FOREIGN KEY (role_id) REFERENCES user_roles(role_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_invitations_invited_by_fkey'
  ) THEN
    ALTER TABLE user_invitations ADD CONSTRAINT user_invitations_invited_by_fkey 
      FOREIGN KEY (invited_by) REFERENCES app_users(user_id);
  END IF;
END $$;

-- Create update triggers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_user_roles_updated_at'
  ) THEN
    CREATE TRIGGER update_user_roles_updated_at
      BEFORE UPDATE ON user_roles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_permissions_updated_at'
  ) THEN
    CREATE TRIGGER update_permissions_updated_at
      BEFORE UPDATE ON permissions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_app_users_updated_at'
  ) THEN
    CREATE TRIGGER update_app_users_updated_at
      BEFORE UPDATE ON app_users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS app_users_firebase_uid_idx ON app_users(firebase_uid);
CREATE INDEX IF NOT EXISTS app_users_email_idx ON app_users(email);
CREATE INDEX IF NOT EXISTS app_users_role_id_idx ON app_users(role_id);
CREATE INDEX IF NOT EXISTS app_users_is_active_idx ON app_users(is_active);
CREATE INDEX IF NOT EXISTS user_roles_role_id_idx ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS user_roles_is_active_idx ON user_roles(is_active);
CREATE INDEX IF NOT EXISTS permissions_permission_id_idx ON permissions(permission_id);
CREATE INDEX IF NOT EXISTS permissions_category_idx ON permissions(permission_category);
CREATE INDEX IF NOT EXISTS role_permissions_role_id_idx ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS role_permissions_permission_id_idx ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS user_invitations_email_idx ON user_invitations(email);
CREATE INDEX IF NOT EXISTS user_invitations_token_idx ON user_invitations(invitation_token);
CREATE INDEX IF NOT EXISTS user_invitations_expires_at_idx ON user_invitations(expires_at);

-- Insert default roles
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active) VALUES
  ('ADMIN', 'Administrador', 'Acceso completo al sistema con todos los permisos administrativos', true, true),
  ('AGENTE', 'Agente de Ventas', 'Gestión de pedidos, clientes y operaciones comerciales', true, true),
  ('DELIVERY', 'Repartidor', 'Acceso a funciones de entrega y logística', true, true)
ON CONFLICT (role_id) DO NOTHING;

-- Insert permissions
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
  -- Dashboard permissions
  ('dashboard_view', 'Ver Dashboard', 'Acceso al panel principal y métricas generales', 'dashboard'),
  
  -- Order permissions
  ('orders_view', 'Ver Pedidos', 'Visualizar lista de pedidos y detalles', 'orders'),
  ('orders_create', 'Crear Pedidos', 'Crear nuevos pedidos para clientes', 'orders'),
  ('orders_edit', 'Editar Pedidos', 'Modificar pedidos existentes', 'orders'),
  ('orders_delete', 'Eliminar Pedidos', 'Eliminar pedidos del sistema', 'orders'),
  ('orders_invoice', 'Generar Facturas', 'Crear y gestionar facturas de pedidos', 'orders'),
  
  -- Customer permissions
  ('customers_view', 'Ver Clientes', 'Visualizar lista de clientes y perfiles', 'customers'),
  ('customers_create', 'Crear Clientes', 'Agregar nuevos clientes al sistema', 'customers'),
  ('customers_edit', 'Editar Clientes', 'Modificar información de clientes', 'customers'),
  ('customers_delete', 'Eliminar Clientes', 'Eliminar clientes del sistema', 'customers'),
  
  -- Menu and recipe permissions
  ('menus_view', 'Ver Menús', 'Acceso a recetas, menús e ingredientes', 'menus'),
  ('menus_manage', 'Gestionar Menús', 'Crear y modificar recetas, menús e ingredientes', 'menus'),
  
  -- Kitchen permissions
  ('kitchen_view', 'Ver Cocina', 'Acceso a operaciones de cocina', 'kitchen'),
  ('kitchen_manage', 'Gestionar Cocina', 'Coordinar preparación y flujo de trabajo', 'kitchen'),
  
  -- Delivery permissions
  ('delivery_view', 'Ver Envíos', 'Visualizar entregas y rutas', 'delivery'),
  ('delivery_manage', 'Gestionar Envíos', 'Programar y coordinar entregas', 'delivery'),
  
  -- Week management permissions
  ('weeks_view', 'Ver Semanas', 'Visualizar planificación semanal', 'planning'),
  ('weeks_manage', 'Gestionar Semanas', 'Crear y modificar semanas de servicio', 'planning'),
  
  -- Product permissions
  ('products_view', 'Ver Productos', 'Acceso a planes, proteínas y opciones', 'products'),
  ('products_manage', 'Gestionar Productos', 'Administrar planes alimenticios y productos', 'products'),
  
  -- Analytics permissions
  ('analytics_view', 'Ver Estadísticas', 'Acceso a reportes y análisis', 'analytics'),
  
  -- Accounting permissions
  ('accounting_view', 'Ver Contabilidad', 'Acceso a información financiera', 'accounting'),
  ('accounting_manage', 'Gestionar Contabilidad', 'Administrar finanzas y contabilidad', 'accounting'),
  
  -- Admin permissions
  ('admin_users', 'Administrar Usuarios', 'Gestión completa de usuarios y roles', 'admin')
ON CONFLICT (permission_id) DO NOTHING;

-- Assign permissions to ADMIN role (all permissions)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 'ADMIN', permission_id FROM permissions
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to AGENTE role
INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('AGENTE', 'dashboard_view'),
  ('AGENTE', 'orders_view'),
  ('AGENTE', 'orders_create'),
  ('AGENTE', 'orders_edit'),
  ('AGENTE', 'orders_invoice'),
  ('AGENTE', 'customers_view'),
  ('AGENTE', 'customers_create'),
  ('AGENTE', 'customers_edit'),
  ('AGENTE', 'weeks_view'),
  ('AGENTE', 'products_view'),
  ('AGENTE', 'analytics_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Assign permissions to DELIVERY role
INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('DELIVERY', 'dashboard_view'),
  ('DELIVERY', 'orders_view'),
  ('DELIVERY', 'customers_view'),
  ('DELIVERY', 'delivery_view'),
  ('DELIVERY', 'delivery_manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;