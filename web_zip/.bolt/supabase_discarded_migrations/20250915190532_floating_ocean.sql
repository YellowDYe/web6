/*
  # Create Admin User and Role System

  1. New Tables
    - Ensures user_roles and app_users tables exist with proper structure
    - Creates default admin role and user

  2. Security
    - Sets up proper RLS policies for user management
    - Ensures admin users can manage the system

  3. Default Data
    - Creates 'admin' role with full permissions
    - Creates default admin user (you'll need to set up Firebase auth separately)
*/

-- Ensure user_roles table exists
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id text UNIQUE NOT NULL,
  role_name text NOT NULL,
  role_description text DEFAULT '',
  is_system_role boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ensure app_users table exists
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_app_users_firebase_uid ON app_users(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_app_users_role_id ON app_users(role_id);
CREATE INDEX IF NOT EXISTS idx_app_users_role_id_active ON app_users(role_id, is_active);

-- Enable RLS
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_roles
DROP POLICY IF EXISTS "Users can read all roles" ON user_roles;
CREATE POLICY "Users can read all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (true);

-- Create RLS policies for app_users
DROP POLICY IF EXISTS "Users can read own data" ON app_users;
CREATE POLICY "Users can read own data"
  ON app_users FOR SELECT
  TO authenticated
  USING (firebase_uid = (jwt() ->> 'sub'));

DROP POLICY IF EXISTS "Users can update own data" ON app_users;
CREATE POLICY "Users can update own data"
  ON app_users FOR UPDATE
  TO authenticated
  USING (firebase_uid = (jwt() ->> 'sub'))
  WITH CHECK (firebase_uid = (jwt() ->> 'sub'));

DROP POLICY IF EXISTS "Admins can manage all users" ON app_users;
CREATE POLICY "Admins can manage all users"
  ON app_users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users au 
      WHERE au.firebase_uid = (jwt() ->> 'sub') 
      AND au.is_active = true 
      AND au.role_id <> 'customer'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users au 
      WHERE au.firebase_uid = (jwt() ->> 'sub') 
      AND au.is_active = true 
      AND au.role_id <> 'customer'
    )
  );

-- Insert default admin role if it doesn't exist
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active)
VALUES ('admin', 'Administrator', 'Full system administrator with all permissions', true, true)
ON CONFLICT (role_id) DO NOTHING;

-- Insert other default roles
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active)
VALUES 
  ('editor', 'Editor', 'Content editor with limited administrative access', true, true),
  ('viewer', 'Viewer', 'Read-only access to admin panel', true, true),
  ('customer', 'Customer', 'Regular customer account', true, true)
ON CONFLICT (role_id) DO NOTHING;

-- Create a default admin user (you'll need to update the firebase_uid after creating the Firebase user)
-- This creates a placeholder that you can update with the actual Firebase UID
INSERT INTO app_users (
  user_id, 
  firebase_uid, 
  email, 
  full_name, 
  role_id, 
  is_active
)
VALUES (
  'admin-001',
  NULL, -- You'll need to update this with the actual Firebase UID
  'admin@holadieta.com',
  'System Administrator',
  'admin',
  true
)
ON CONFLICT (user_id) DO NOTHING;

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_user_roles_updated_at ON user_roles;
CREATE TRIGGER update_user_roles_updated_at
    BEFORE UPDATE ON user_roles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_users_updated_at ON app_users;
CREATE TRIGGER update_app_users_updated_at
    BEFORE UPDATE ON app_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();