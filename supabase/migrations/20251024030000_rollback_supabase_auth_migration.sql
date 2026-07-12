/*
  # Rollback Failed Supabase Auth Migration

  ## Overview
  This migration rolls back the failed attempt to migrate from Firebase Auth to Supabase Auth.
  It restores the application to use Firebase authentication as originally designed.

  ## Changes

  1. Remove Supabase Auth Integration
    - Drop handle_new_user() function created for Supabase Auth
    - Drop on_auth_user_created trigger on auth.users
    - Drop link_app_user_to_auth() helper function
    - Drop update_migration_status() function
    - Drop log_migration_event() function

  2. Restore app_users Schema
    - Remove auth_user_id column (Supabase Auth reference)
    - Restore firebase_uid column if renamed to firebase_uid_legacy
    - Remove migration tracking columns
    - Remove firebase_password_hash column

  3. Remove Migration Tracking Tables
    - Drop migration_logs table

  4. Restore RLS Policies
    - Restore original app_users policies for Firebase Auth
    - Restore original user_invitations policies

  5. Clean Up Indexes
    - Remove auth_user_id index
    - Restore firebase_uid index

  ## Notes
  - This rollback restores Firebase Auth as the primary authentication system
  - The bank_account_reconciliations feature remains intact and working
  - All user data is preserved with firebase_uid references
*/

-- Step 1: Drop Supabase Auth functions
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS link_app_user_to_auth(text, uuid) CASCADE;
DROP FUNCTION IF EXISTS update_migration_status(text, text, text) CASCADE;
DROP FUNCTION IF EXISTS log_migration_event(text, text, text, text, uuid, text) CASCADE;

-- Step 2: Drop migration logs table
DROP TABLE IF EXISTS migration_logs CASCADE;

-- Step 3: Drop Supabase Auth related columns from app_users
DO $$
BEGIN
  -- Drop auth_user_id column if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'auth_user_id'
  ) THEN
    ALTER TABLE app_users DROP COLUMN auth_user_id;
  END IF;

  -- Restore firebase_uid from firebase_uid_legacy if it was renamed
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'firebase_uid'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'firebase_uid_legacy'
  ) THEN
    ALTER TABLE app_users RENAME COLUMN firebase_uid_legacy TO firebase_uid;
  END IF;

  -- Drop migration tracking columns
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'migration_status'
  ) THEN
    ALTER TABLE app_users DROP COLUMN migration_status;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'password_migrated_at'
  ) THEN
    ALTER TABLE app_users DROP COLUMN password_migrated_at;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'migration_notes'
  ) THEN
    ALTER TABLE app_users DROP COLUMN migration_notes;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'firebase_password_hash'
  ) THEN
    ALTER TABLE app_users DROP COLUMN firebase_password_hash;
  END IF;
END $$;

-- Step 4: Drop and recreate indexes
DROP INDEX IF EXISTS idx_app_users_auth_user_id;
DROP INDEX IF EXISTS idx_app_users_migration_status;
DROP INDEX IF EXISTS idx_app_users_password_migrated_at;

-- Recreate firebase_uid index if needed
CREATE INDEX IF NOT EXISTS idx_app_users_firebase_uid ON app_users(firebase_uid);

-- Step 5: Restore original RLS policies for app_users
DROP POLICY IF EXISTS "Authenticated users can view all app users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can update own profile" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can insert app users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can delete app users" ON app_users;

-- Restore simple authenticated user policies for Firebase Auth
CREATE POLICY "Users can manage app users"
  ON app_users
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Step 6: Restore original RLS policies for user_invitations
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can delete invitations" ON user_invitations;

-- Restore simple authenticated user policies
CREATE POLICY "Users can manage invitations"
  ON user_invitations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Step 7: Update column comments to reflect Firebase Auth
COMMENT ON COLUMN app_users.firebase_uid IS
  'Firebase UID for user authentication. This is the primary authentication identifier.';

COMMENT ON TABLE app_users IS
  'Application users table. Uses Firebase Authentication for user management.';

-- Step 8: Verify bank_account_reconciliations compatibility
-- The reconciliations table references auth.users(id) which won't work with Firebase
-- We need to make it compatible by removing the foreign key constraint

DO $$
BEGIN
  -- Drop the foreign key constraint on created_by if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name LIKE '%bank_account_reconciliations_created_by%'
    AND table_name = 'bank_account_reconciliations'
  ) THEN
    ALTER TABLE bank_account_reconciliations
      DROP CONSTRAINT bank_account_reconciliations_created_by_fkey;
  END IF;

  -- Change created_by to text to store Firebase UIDs
  ALTER TABLE bank_account_reconciliations
    ALTER COLUMN created_by TYPE text USING created_by::text;
END $$;

-- Update reconciliation policies to work without auth.uid()
DROP POLICY IF EXISTS "Users can create reconciliations" ON bank_account_reconciliations;
DROP POLICY IF EXISTS "Users can update own recent reconciliations" ON bank_account_reconciliations;

CREATE POLICY "Authenticated users can create reconciliations"
  ON bank_account_reconciliations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update recent reconciliations"
  ON bank_account_reconciliations
  FOR UPDATE
  TO authenticated
  USING (created_at > now() - interval '24 hours')
  WITH CHECK (created_at > now() - interval '24 hours');

-- Add comment explaining the Firebase UID storage
COMMENT ON COLUMN bank_account_reconciliations.created_by IS
  'Firebase UID of the user who created this reconciliation. References app_users.firebase_uid.';
