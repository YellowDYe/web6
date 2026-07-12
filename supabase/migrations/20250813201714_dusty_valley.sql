/*
  # User Management System - Complete Redesign

  1. New Tables
    - `app_users` - Core user accounts with Firebase integration
    - `user_roles` - Simple role definitions
    - `permissions` - System permissions
    - `role_permissions` - Role-permission mapping
    - `user_invitations` - Email invitation system

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
    - Proper foreign key constraints

  3. Default Data
    - Create system roles (ADMIN, MANAGER, STAFF)
    - Create core permissions
    - Assign permissions to roles
*/

-- Drop existing tables if they exist (clean slate)
DROP TABLE IF EXISTS user_invitations CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS app_users CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;

-- Create user_roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id text UNIQUE NOT NULL,
  role_name text NOT NULL,
  role_description text NOT NULL DEFAULT '',
  is_system_role boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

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

-- Create role_permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id text NOT NULL REFERENCES user_roles(role_id) ON DELETE CASCADE,
  permission_id text NOT NULL REFERENCES permissions(permission_id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(role_id, permission_id)
);

-- Create app_users table
CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text UNIQUE NOT NULL,
  firebase_uid text UNIQUE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role_id text NOT NULL REFERENCES user_roles(role_id),
  is_active boolean DEFAULT true,
  last_login timestamptz,
  invitation_accepted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_invitations table
CREATE TABLE IF NOT EXISTS user_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id text UNIQUE NOT NULL,
  email text NOT NULL,
  role_id text NOT NULL REFERENCES user_roles(role_id),
  invited_by text NOT NULL REFERENCES app_users(user_id),
  invitation_token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can read all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can read all permissions"
  ON permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can read role permissions"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage app users"
  ON app_users FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can manage invitations"
  ON user_invitations FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_app_users_firebase_uid ON app_users(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_app_users_role_id ON app_users(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_user_invitations_token ON user_invitations(invitation_token);
CREATE INDEX IF NOT EXISTS idx_user_invitations_email ON user_invitations(email);

-- Create update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_roles_updated_at
  BEFORE UPDATE ON user_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_permissions_updated_at
  BEFORE UPDATE ON permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_app_users_updated_at
  BEFORE UPDATE ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default roles
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active) VALUES
('ADMIN', 'Administrador', 'Acceso completo al sistema con todos los permisos', true, true),
('MANAGER', 'Gerente', 'Gestión de operaciones y supervisión de equipos', true, true),
('STAFF', 'Personal', 'Acceso básico para operaciones diarias', true, true);

-- Insert permissions
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
-- Dashboard
('dashboard_view', 'Ver Dashboard', 'Acceso al panel principal y métricas', 'dashboard'),

-- Orders
('orders_view', 'Ver Pedidos', 'Visualizar lista de pedidos', 'orders'),
('orders_create', 'Crear Pedidos', 'Crear nuevos pedidos', 'orders'),
('orders_edit', 'Editar Pedidos', 'Modificar pedidos existentes', 'orders'),
('orders_delete', 'Eliminar Pedidos', 'Eliminar pedidos del sistema', 'orders'),

-- Customers
('customers_view', 'Ver Clientes', 'Visualizar lista de clientes', 'customers'),
('customers_create', 'Crear Clientes', 'Agregar nuevos clientes', 'customers'),
('customers_edit', 'Editar Clientes', 'Modificar información de clientes', 'customers'),
('customers_delete', 'Eliminar Clientes', 'Eliminar clientes del sistema', 'customers'),

-- Menus & Recipes
('menus_view', 'Ver Menús', 'Acceso a recetas y menús', 'menus'),
('menus_manage', 'Gestionar Menús', 'Crear y editar recetas y menús', 'menus'),
('ingredients_manage', 'Gestionar Ingredientes', 'Administrar ingredientes y categorías', 'menus'),

-- Kitchen Operations
('kitchen_view', 'Ver Cocina', 'Acceso a operaciones de cocina', 'kitchen'),
('kitchen_manage', 'Gestionar Cocina', 'Administrar procesos de cocina', 'kitchen'),

-- Delivery
('delivery_view', 'Ver Envíos', 'Visualizar entregas y rutas', 'delivery'),
('delivery_manage', 'Gestionar Envíos', 'Administrar entregas y logística', 'delivery'),

-- Products & Plans
('products_view', 'Ver Productos', 'Acceso a planes y productos', 'products'),
('products_manage', 'Gestionar Productos', 'Administrar planes alimenticios y productos', 'products'),

-- Analytics
('analytics_view', 'Ver Estadísticas', 'Acceso a reportes y análisis', 'analytics'),

-- Accounting
('accounting_view', 'Ver Contabilidad', 'Acceso a información financiera', 'accounting'),
('accounting_manage', 'Gestionar Contabilidad', 'Administrar finanzas y contabilidad', 'accounting'),

-- Administration
('admin_users', 'Administrar Usuarios', 'Gestionar usuarios del sistema', 'admin'),
('admin_roles', 'Administrar Roles', 'Gestionar roles y permisos', 'admin'),
('admin_system', 'Configuración Sistema', 'Configuración avanzada del sistema', 'admin');

-- Assign permissions to roles
-- ADMIN: All permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT 'ADMIN', permission_id FROM permissions;

-- MANAGER: Most permissions except admin functions
INSERT INTO role_permissions (role_id, permission_id)
SELECT 'MANAGER', permission_id FROM permissions 
WHERE permission_category != 'admin';

-- STAFF: Basic operational permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
('STAFF', 'dashboard_view'),
('STAFF', 'orders_view'),
('STAFF', 'orders_create'),
('STAFF', 'customers_view'),
('STAFF', 'customers_create'),
('STAFF', 'menus_view'),
('STAFF', 'kitchen_view'),
('STAFF', 'delivery_view'),
('STAFF', 'products_view');