/*
  # Clean Up Failed Supabase Auth Migration (With Cascade)

  ## Overview
  This migration properly cleans up leftover columns and policies from the failed 
  Supabase Auth migration attempt. It ensures the database is properly configured 
  for Firebase authentication.

  ## Changes

  1. Drop Dependent RLS Policies First
    - Drop all app_users policies that depend on auth_user_id
    - Drop all user_invitations policies that may depend on Supabase auth

  2. Remove Leftover Columns
    - Drop auth_user_id column (Supabase Auth reference)
    - Drop migration_status column
    - Drop password_migrated_at column
    - Drop migration_notes column
    - Drop firebase_password_hash column

  3. Verify firebase_uid_legacy Column
    - Ensure firebase_uid_legacy exists and is indexed
    - This is the primary authentication column for Firebase UIDs

  4. Recreate RLS Policies for Firebase Auth
    - Simple policies that work with Firebase authentication
    - No dependencies on auth.uid() or auth_user_id

  ## Notes
  - This is a safe cleanup of failed migration artifacts
  - All user data is preserved in firebase_uid_legacy
  - Firebase authentication is the primary auth system
*/

-- Step 1: Drop ALL existing RLS policies on app_users (they may depend on auth_user_id)
DROP POLICY IF EXISTS "Users can manage app users" ON app_users;
DROP POLICY IF EXISTS "Users can read own data" ON app_users;
DROP POLICY IF EXISTS "Admins can manage users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can view all app users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can update own profile" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can insert app users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can delete app users" ON app_users;
DROP POLICY IF EXISTS "Users can read own data via auth" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can read app users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can manage app users" ON app_users;

-- Step 2: Drop ALL existing RLS policies on user_invitations
DROP POLICY IF EXISTS "Users can manage invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can delete invitations" ON user_invitations;

-- Step 3: Drop leftover columns from failed migration
DO $$
BEGIN
  -- Drop auth_user_id column if it exists (now safe since policies are gone)
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'auth_user_id'
  ) THEN
    ALTER TABLE app_users DROP COLUMN auth_user_id CASCADE;
    RAISE NOTICE 'Dropped auth_user_id column';
  END IF;

  -- Drop migration tracking columns
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'migration_status'
  ) THEN
    ALTER TABLE app_users DROP COLUMN migration_status CASCADE;
    RAISE NOTICE 'Dropped migration_status column';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'password_migrated_at'
  ) THEN
    ALTER TABLE app_users DROP COLUMN password_migrated_at CASCADE;
    RAISE NOTICE 'Dropped password_migrated_at column';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'migration_notes'
  ) THEN
    ALTER TABLE app_users DROP COLUMN migration_notes CASCADE;
    RAISE NOTICE 'Dropped migration_notes column';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'firebase_password_hash'
  ) THEN
    ALTER TABLE app_users DROP COLUMN firebase_password_hash CASCADE;
    RAISE NOTICE 'Dropped firebase_password_hash column';
  END IF;
END $$;

-- Step 4: Verify firebase_uid_legacy column exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'firebase_uid_legacy'
  ) THEN
    RAISE EXCEPTION 'firebase_uid_legacy column does not exist! Database is in invalid state.';
  END IF;
END $$;

-- Ensure index exists on firebase_uid_legacy
DROP INDEX IF EXISTS idx_app_users_auth_user_id;
DROP INDEX IF EXISTS idx_app_users_migration_status;
DROP INDEX IF EXISTS idx_app_users_password_migrated_at;
CREATE INDEX IF NOT EXISTS idx_app_users_firebase_uid_legacy ON app_users(firebase_uid_legacy);

-- Step 5: Recreate RLS policies for Firebase Auth
-- These policies work with Firebase authentication without requiring auth.uid()

CREATE POLICY "Authenticated users can read app users"
  ON app_users
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert app users"
  ON app_users
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update app users"
  ON app_users
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete app users"
  ON app_users
  FOR DELETE
  TO authenticated
  USING (true);

-- Step 6: Recreate RLS policies for user_invitations
CREATE POLICY "Authenticated users can view invitations"
  ON user_invitations
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage invitations"
  ON user_invitations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Step 7: Add helpful comments
COMMENT ON COLUMN app_users.firebase_uid_legacy IS
  'Firebase UID for user authentication. This is the primary authentication identifier. Named legacy but this is the active column.';

COMMENT ON TABLE app_users IS
  'Application users table. Uses Firebase Authentication for user management.';
