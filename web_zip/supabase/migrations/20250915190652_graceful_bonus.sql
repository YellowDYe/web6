/*
  # Setup Authentication for Existing app_users Table

  1. Updates
    - Ensure proper indexes exist for authentication queries
    - Update RLS policies for app_users table to work with Firebase auth
    - Create sample admin user if none exists

  2. Security
    - Enable RLS on app_users table
    - Add policies for authenticated users to read their own data
    - Add policies for admins to manage all users
*/

-- Ensure proper indexes exist for authentication queries
CREATE INDEX IF NOT EXISTS idx_app_users_firebase_uid ON app_users(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_app_users_role_id ON app_users(role_id);
CREATE INDEX IF NOT EXISTS idx_app_users_role_id_active ON app_users(role_id, is_active);

-- Enable RLS on app_users table (if not already enabled)
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Users can read own data" ON app_users;
DROP POLICY IF EXISTS "Users can update own data" ON app_users;
DROP POLICY IF EXISTS "Admins can manage all users" ON app_users;

-- Create RLS policies for app_users table
CREATE POLICY "Users can read own data"
  ON app_users
  FOR SELECT
  TO authenticated
  USING (firebase_uid = (jwt() ->> 'sub'));

CREATE POLICY "Users can update own data"
  ON app_users
  FOR UPDATE
  TO authenticated
  USING (firebase_uid = (jwt() ->> 'sub'))
  WITH CHECK (firebase_uid = (jwt() ->> 'sub'));

CREATE POLICY "Admins can manage all users"
  ON app_users
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users au
      WHERE au.firebase_uid = (jwt() ->> 'sub')
      AND au.is_active = true
      AND au.role_id != 'customer'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users au
      WHERE au.firebase_uid = (jwt() ->> 'sub')
      AND au.is_active = true
      AND au.role_id != 'customer'
    )
  );

-- Create a sample admin user if no admin users exist
DO $$
BEGIN
  -- Check if any admin users exist
  IF NOT EXISTS (
    SELECT 1 FROM app_users 
    WHERE role_id IN ('admin', 'super_admin') 
    AND is_active = true
  ) THEN
    -- Insert a sample admin user (you'll need to update the firebase_uid after creating the Firebase user)
    INSERT INTO app_users (
      user_id,
      email,
      full_name,
      role_id,
      is_active,
      firebase_uid
    ) VALUES (
      'admin-' || gen_random_uuid()::text,
      'admin@holadieta.com',
      'Admin User',
      'admin',
      true,
      null -- This needs to be updated with the actual Firebase UID after creating the user
    )
    ON CONFLICT (email) DO NOTHING;
    
    RAISE NOTICE 'Sample admin user created. Please update firebase_uid after creating Firebase user.';
  END IF;
END $$;