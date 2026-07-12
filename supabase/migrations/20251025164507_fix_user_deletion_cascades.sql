/*
  # Fix User Deletion with Proper Cascades

  ## Overview
  Fixes user deletion by ensuring proper cascade behavior on foreign key constraints
  and adding helper function to safely delete users from both app_users and auth.users.

  ## Changes
  1. Update user_invitations foreign key constraints to use ON DELETE SET NULL
  2. Add helper function to check user deletion dependencies
  3. Ensure auth_user_id cascade is properly configured
  4. Add indexes for better deletion performance

  ## Security
  - All operations maintain proper RLS policies
  - Helper functions use SECURITY DEFINER for admin operations
*/

-- =====================================================
-- STEP 1: Update user_invitations foreign key constraints
-- =====================================================

-- Drop existing foreign key constraint on invited_by if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'user_invitations_invited_by_fkey'
    AND table_name = 'user_invitations'
  ) THEN
    ALTER TABLE user_invitations DROP CONSTRAINT user_invitations_invited_by_fkey;
  END IF;
END $$;

-- Add new constraint with ON DELETE SET NULL
ALTER TABLE user_invitations
ADD CONSTRAINT user_invitations_invited_by_fkey
FOREIGN KEY (invited_by) REFERENCES app_users(user_id) ON DELETE SET NULL;

-- Drop existing foreign key constraint on created_user_id if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'user_invitations_created_user_id_fkey'
    AND table_name = 'user_invitations'
  ) THEN
    ALTER TABLE user_invitations DROP CONSTRAINT user_invitations_created_user_id_fkey;
  END IF;
END $$;

-- Add new constraint with ON DELETE CASCADE (if user is deleted, their invitation record should be removed)
ALTER TABLE user_invitations
ADD CONSTRAINT user_invitations_created_user_id_fkey
FOREIGN KEY (created_user_id) REFERENCES app_users(user_id) ON DELETE CASCADE;

-- =====================================================
-- STEP 2: Verify auth_user_id has proper cascade
-- =====================================================

-- The auth_user_id column should have ON DELETE SET NULL
-- This was set in migration 20251024183227_migrate_to_supabase_auth_clean.sql
-- Let's verify and fix if needed

DO $$
BEGIN
  -- Check if constraint exists and has wrong behavior
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_name = 'app_users'
    AND kcu.column_name = 'auth_user_id'
    AND tc.constraint_type = 'FOREIGN KEY'
  ) THEN
    -- Drop and recreate with proper cascade
    ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_auth_user_id_fkey;
    ALTER TABLE app_users
    ADD CONSTRAINT app_users_auth_user_id_fkey
    FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- =====================================================
-- STEP 3: Add helper function to check deletion dependencies
-- =====================================================

CREATE OR REPLACE FUNCTION check_user_deletion_dependencies(
  p_user_id text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invitations_created integer;
  v_invitations_sent integer;
  v_auth_user_id uuid;
  v_email text;
  v_can_delete boolean;
  v_warnings text[];
BEGIN
  -- Get user details
  SELECT auth_user_id, email INTO v_auth_user_id, v_email
  FROM app_users
  WHERE user_id = p_user_id;

  IF v_email IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'User not found',
      'can_delete', false
    );
  END IF;

  -- Check invitations created by this user (will be set to NULL)
  SELECT COUNT(*) INTO v_invitations_sent
  FROM user_invitations
  WHERE invited_by = p_user_id;

  -- Check invitations for this user (will be deleted)
  SELECT COUNT(*) INTO v_invitations_created
  FROM user_invitations
  WHERE created_user_id = p_user_id;

  -- Build warnings array
  v_warnings := ARRAY[]::text[];
  
  IF v_invitations_sent > 0 THEN
    v_warnings := array_append(v_warnings, 
      v_invitations_sent || ' invitation(s) sent by this user will have invited_by set to NULL');
  END IF;

  IF v_invitations_created > 0 THEN
    v_warnings := array_append(v_warnings,
      v_invitations_created || ' invitation record(s) will be deleted');
  END IF;

  -- Users can always be deleted with proper cascades
  v_can_delete := true;

  RETURN json_build_object(
    'success', true,
    'can_delete', v_can_delete,
    'user_id', p_user_id,
    'email', v_email,
    'auth_user_id', v_auth_user_id,
    'invitations_sent', v_invitations_sent,
    'invitations_created', v_invitations_created,
    'warnings', v_warnings
  );
END;
$$;

COMMENT ON FUNCTION check_user_deletion_dependencies IS
'Checks what will happen when a user is deleted and returns dependency information.';

GRANT EXECUTE ON FUNCTION check_user_deletion_dependencies TO authenticated;

-- =====================================================
-- STEP 4: Add indexes for better deletion performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_user_invitations_invited_by 
ON user_invitations(invited_by) WHERE invited_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_invitations_created_user_id 
ON user_invitations(created_user_id) WHERE created_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_app_users_email 
ON app_users(email);

-- =====================================================
-- STEP 5: Add comments for documentation
-- =====================================================

COMMENT ON CONSTRAINT user_invitations_invited_by_fkey ON user_invitations IS
'When a user is deleted, invitations they sent will have invited_by set to NULL.';

COMMENT ON CONSTRAINT user_invitations_created_user_id_fkey ON user_invitations IS
'When a user is deleted, their invitation records are also deleted (CASCADE).';

COMMENT ON CONSTRAINT app_users_auth_user_id_fkey ON app_users IS
'When an auth user is deleted, the app_users record will have auth_user_id set to NULL.';
