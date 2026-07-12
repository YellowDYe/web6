/*
  # Migrate to Supabase Authentication

  ## Overview
  Complete migration from Firebase to Supabase Auth system.

  ## Changes
  1. Add auth_user_id column for Supabase auth integration
  2. Archive Firebase UID column
  3. Set all existing users to ADMIN role
  4. Create auto-sync function for new auth users
  5. Update RLS policies for Supabase auth
*/

-- Step 1: Add auth_user_id column
ALTER TABLE app_users 
ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Step 2: Rename firebase_uid_legacy to firebase_uid_archived
ALTER TABLE app_users 
RENAME COLUMN firebase_uid_legacy TO firebase_uid_archived;

-- Step 3: Add migration tracking columns
ALTER TABLE app_users 
ADD COLUMN IF NOT EXISTS temp_password_set boolean DEFAULT false;

ALTER TABLE app_users 
ADD COLUMN IF NOT EXISTS migrated_to_supabase_at timestamptz;

-- Step 4: Set all existing users to ADMIN role
UPDATE app_users SET role_id = 'ADMIN';

-- Step 5: Mark existing users as needing migration
UPDATE app_users 
SET temp_password_set = true 
WHERE auth_user_id IS NULL;

-- Step 6: Create indexes
CREATE INDEX IF NOT EXISTS idx_app_users_auth_user_id ON app_users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_app_users_temp_password ON app_users(temp_password_set);

-- Step 7: Drop existing function and trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_auth_user() CASCADE;
DROP FUNCTION IF EXISTS link_app_user_to_auth(text, uuid) CASCADE;

-- Step 8: Create function to handle new auth users
CREATE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  new_user_id text;
  existing_user record;
BEGIN
  SELECT * INTO existing_user
  FROM app_users
  WHERE email = NEW.email AND auth_user_id IS NULL
  LIMIT 1;

  IF existing_user.id IS NOT NULL THEN
    UPDATE app_users
    SET 
      auth_user_id = NEW.id,
      migrated_to_supabase_at = now(),
      temp_password_set = false,
      updated_at = now()
    WHERE id = existing_user.id;
  ELSE
    SELECT COALESCE(
      'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
      'USR1'
    ) INTO new_user_id
    FROM app_users
    WHERE user_id ~ '^USR[0-9]+$';

    INSERT INTO app_users (
      user_id, auth_user_id, email, full_name, role_id, 
      is_active, temp_password_set, migrated_to_supabase_at
    ) VALUES (
      new_user_id, NEW.id, NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
      'ADMIN', true, false, now()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 9: Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

-- Step 10: Create helper function
CREATE FUNCTION link_app_user_to_auth(user_email text, auth_id uuid)
RETURNS boolean AS $$
DECLARE
  rows_updated integer;
BEGIN
  UPDATE app_users
  SET 
    auth_user_id = auth_id,
    migrated_to_supabase_at = now(),
    temp_password_set = false,
    updated_at = now()
  WHERE email = user_email AND auth_user_id IS NULL;
  
  GET DIAGNOSTICS rows_updated = ROW_COUNT;
  RETURN rows_updated > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 11: Update app_users RLS policies
DROP POLICY IF EXISTS "Users can manage app users" ON app_users;
DROP POLICY IF EXISTS "Users can read own data" ON app_users;
DROP POLICY IF EXISTS "Admins can manage users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can view all users" ON app_users;
DROP POLICY IF EXISTS "Users can update own profile" ON app_users;
DROP POLICY IF EXISTS "System can insert users" ON app_users;
DROP POLICY IF EXISTS "System can delete users" ON app_users;

CREATE POLICY "Auth users can view all users"
  ON app_users FOR SELECT TO authenticated USING (true);

CREATE POLICY "Auth users can update own profile"
  ON app_users FOR UPDATE TO authenticated
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

CREATE POLICY "Auth users can insert users"
  ON app_users FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Auth users can delete users"
  ON app_users FOR DELETE TO authenticated USING (true);

-- Step 12: Update user_invitations RLS policies
DROP POLICY IF EXISTS "Users can manage invitations" ON user_invitations;
DROP POLICY IF EXISTS "Users can read invitations" ON user_invitations;
DROP POLICY IF EXISTS "Admins can manage invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can delete invitations" ON user_invitations;

CREATE POLICY "Auth users view invitations"
  ON user_invitations FOR SELECT TO authenticated USING (true);

CREATE POLICY "Auth users create invitations"
  ON user_invitations FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Auth users update invitations"
  ON user_invitations FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Auth users delete invitations"
  ON user_invitations FOR DELETE TO authenticated USING (true);
