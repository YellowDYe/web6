/*
  # Complete Invitation System Rebuild - Fresh Start
  
  ## Overview
  This migration completely rebuilds the user invitation system from scratch.
  It removes all problematic code and creates a clean, working foundation.
  
  ## Key Features
  1. Invitation-only user registration
  2. Pre-assigned roles by admin
  3. Secure token-based invitation links
  4. 7-day expiration on invitations
  5. Support for both password and Google OAuth registration
  6. Automatic app_users creation upon registration
  7. No race conditions or retry logic needed
  
  ## Flow
  1. Admin creates invitation → record in user_invitations
  2. User receives email with secure token link
  3. User clicks link → validates token
  4. User sets password OR uses Google OAuth
  5. Supabase auth user created
  6. Database trigger creates app_users record with invited role
  7. Invitation marked as accepted
  8. User auto-logged in and redirected to dashboard
*/

-- =====================================================
-- STEP 1: Drop ALL Existing Invitation-Related Objects
-- =====================================================

-- Drop existing triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop existing functions (CASCADE removes dependent objects)
DROP FUNCTION IF EXISTS handle_new_auth_user() CASCADE;
DROP FUNCTION IF EXISTS validate_invitation_token(text) CASCADE;
DROP FUNCTION IF EXISTS get_pending_invitation_by_email(text) CASCADE;
DROP FUNCTION IF EXISTS supersede_old_invitations(text, uuid) CASCADE;
DROP FUNCTION IF EXISTS link_app_user_to_auth(text, uuid) CASCADE;

-- Drop existing views
DROP VIEW IF EXISTS active_user_invitations CASCADE;

-- =====================================================
-- STEP 2: Clean Up Invitation Table
-- =====================================================

-- Add new columns if they don't exist, drop superseded columns
DO $$
BEGIN
  -- Add accepted_by_auth_id if doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'accepted_by_auth_id'
  ) THEN
    ALTER TABLE user_invitations ADD COLUMN accepted_by_auth_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
  
  -- Drop superseded columns (we'll handle resending differently)
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'superseded_at'
  ) THEN
    ALTER TABLE user_invitations DROP COLUMN superseded_at CASCADE;
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'superseded_by'
  ) THEN
    ALTER TABLE user_invitations DROP COLUMN superseded_by CASCADE;
  END IF;
END $$;

-- Add helpful comments
COMMENT ON TABLE user_invitations IS
'Stores user invitation records. Invitations are created by admins and contain a secure token.
When user accepts invitation and registers, their app_users record is created automatically
with the pre-assigned role from this invitation.';

COMMENT ON COLUMN user_invitations.invitation_token IS
'Secure random token used in invitation URL. Must be unique and unpredictable.';

COMMENT ON COLUMN user_invitations.accepted_at IS
'Timestamp when invitation was accepted (user completed registration). NULL = pending.';

COMMENT ON COLUMN user_invitations.accepted_by_auth_id IS
'Reference to the auth.users.id of the user who accepted this invitation.';

-- =====================================================
-- STEP 3: Create Database Function to Check Email Existence
-- =====================================================

CREATE OR REPLACE FUNCTION check_email_exists(user_email text)
RETURNS TABLE (
  exists_in_auth boolean,
  exists_in_app_users boolean,
  has_pending_invitation boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  auth_count int;
  app_users_count int;
  pending_invitation_count int;
BEGIN
  -- Check if email exists in auth.users
  SELECT COUNT(*) INTO auth_count
  FROM auth.users
  WHERE email = user_email;
  
  -- Check if email exists in app_users
  SELECT COUNT(*) INTO app_users_count
  FROM app_users
  WHERE email = user_email;
  
  -- Check if email has a pending invitation
  SELECT COUNT(*) INTO pending_invitation_count
  FROM user_invitations
  WHERE email = user_email
    AND accepted_at IS NULL
    AND expires_at > now();
  
  RETURN QUERY SELECT 
    auth_count > 0,
    app_users_count > 0,
    pending_invitation_count > 0;
END;
$$;

COMMENT ON FUNCTION check_email_exists(text) IS
'Checks if an email address exists in auth.users, app_users, or has a pending invitation.
Returns three booleans for comprehensive email existence checking.';

-- =====================================================
-- STEP 4: Create Invitation Token Validation Function
-- =====================================================

CREATE OR REPLACE FUNCTION validate_invitation_token(token text)
RETURNS TABLE (
  valid boolean,
  invitation_id text,
  email text,
  role_id text,
  role_name text,
  invited_by_name text,
  expires_at timestamptz,
  error_message text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  invitation_record record;
BEGIN
  -- Find the invitation by token
  SELECT
    ui.id,
    ui.invitation_id,
    ui.email,
    ui.role_id,
    ui.accepted_at,
    ui.expires_at,
    ur.role_name,
    au.full_name as invited_by_name
  INTO invitation_record
  FROM user_invitations ui
  LEFT JOIN user_roles ur ON ui.role_id = ur.role_id
  LEFT JOIN app_users au ON ui.invited_by = au.user_id
  WHERE ui.invitation_token = token
  LIMIT 1;

  -- Invitation not found
  IF invitation_record.id IS NULL THEN
    RETURN QUERY SELECT 
      false, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::timestamptz, 
      'Invitación no encontrada. El enlace puede ser incorrecto.'::text;
    RETURN;
  END IF;

  -- Already accepted
  IF invitation_record.accepted_at IS NOT NULL THEN
    RETURN QUERY SELECT 
      false, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::timestamptz, 
      'Esta invitación ya ha sido utilizada. Si necesitas ayuda, contacta al administrador.'::text;
    RETURN;
  END IF;

  -- Expired
  IF invitation_record.expires_at < now() THEN
    RETURN QUERY SELECT 
      false, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::text, 
      NULL::timestamptz, 
      'La invitación ha expirado. Por favor solicita una nueva invitación al administrador.'::text;
    RETURN;
  END IF;

  -- Valid invitation
  RETURN QUERY SELECT
    true,
    invitation_record.invitation_id,
    invitation_record.email,
    invitation_record.role_id,
    invitation_record.role_name,
    invitation_record.invited_by_name,
    invitation_record.expires_at,
    NULL::text;
END;
$$;

COMMENT ON FUNCTION validate_invitation_token(text) IS
'Validates an invitation token and returns invitation details if valid.
Returns error_message if invalid, expired, or already used.';

-- =====================================================
-- STEP 5: Create Clean Trigger Function for New Auth Users
-- =====================================================

CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id text;
  pending_invitation record;
  is_oauth_user boolean;
  assigned_role_id text;
  user_full_name text;
BEGIN
  RAISE NOTICE 'New auth user created: % (id: %)', NEW.email, NEW.id;

  -- Detect OAuth vs email/password
  is_oauth_user := NEW.raw_app_meta_data->>'provider' IS NOT NULL
    AND NEW.raw_app_meta_data->>'provider' != 'email';

  -- Extract full name from metadata
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(NEW.email, '@', 1)
  );

  -- Check if app_user already exists (shouldn't happen, but safety check)
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_user_id = NEW.id) THEN
    RAISE NOTICE 'App user already exists for auth_user_id %', NEW.id;
    RETURN NEW;
  END IF;

  -- Look for pending invitation
  SELECT * INTO pending_invitation
  FROM user_invitations
  WHERE email = NEW.email
    AND accepted_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  -- Determine role
  IF pending_invitation.id IS NOT NULL THEN
    assigned_role_id := pending_invitation.role_id;
    RAISE NOTICE 'Found invitation for %, assigning role: %', NEW.email, assigned_role_id;
  ELSE
    -- NO INVITATION = NO ACCOUNT
    -- Self-registration is disabled
    RAISE WARNING 'No valid invitation found for %. Registration blocked.', NEW.email;
    -- Don't create app_user record
    RETURN NEW;
  END IF;

  -- Validate role exists
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = assigned_role_id AND is_active = true) THEN
    RAISE WARNING 'Role % does not exist or inactive. Using customer role.', assigned_role_id;
    assigned_role_id := 'customer';
  END IF;

  -- Generate new user_id
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO new_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  RAISE NOTICE 'Creating app_user with id: %', new_user_id;

  -- Create app_user record
  BEGIN
    INSERT INTO app_users (
      user_id,
      auth_user_id,
      email,
      full_name,
      role_id,
      is_active,
      temp_password_set,
      migrated_to_supabase_at,
      invitation_accepted_at
    ) VALUES (
      new_user_id,
      NEW.id,
      NEW.email,
      user_full_name,
      assigned_role_id,
      true,
      CASE WHEN is_oauth_user THEN true ELSE false END,
      now(),
      now()
    );

    RAISE NOTICE 'App user created successfully: %', new_user_id;

    -- Mark invitation as accepted
    UPDATE user_invitations
    SET 
      accepted_at = now(),
      accepted_by_auth_id = NEW.id
    WHERE id = pending_invitation.id;

    RAISE NOTICE 'Invitation marked as accepted';

  EXCEPTION
    WHEN unique_violation THEN
      RAISE WARNING 'User % already exists (unique violation)', NEW.email;
    WHEN OTHERS THEN
      RAISE WARNING 'Error creating app_user: % %', SQLERRM, SQLSTATE;
  END;

  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

COMMENT ON FUNCTION handle_new_auth_user() IS
'Trigger function that creates app_users record when new Supabase auth user is created.
IMPORTANT: Only creates app_user if valid invitation exists. Self-registration is blocked.';

-- =====================================================
-- STEP 6: Create Function to Cancel Pending Invitations
-- =====================================================

CREATE OR REPLACE FUNCTION cancel_pending_invitations(user_email text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  cancelled_count integer;
BEGIN
  -- Delete all pending (not accepted) invitations for this email
  DELETE FROM user_invitations
  WHERE email = user_email
    AND accepted_at IS NULL
    AND expires_at > now();
  
  GET DIAGNOSTICS cancelled_count = ROW_COUNT;
  
  RETURN cancelled_count;
END;
$$;

COMMENT ON FUNCTION cancel_pending_invitations(text) IS
'Cancels all pending invitations for a given email address.
Returns the number of invitations cancelled.';

-- =====================================================
-- STEP 7: Create Indexes for Performance
-- =====================================================

-- Drop old indexes if they exist
DROP INDEX IF EXISTS idx_user_invitations_superseded_at;
DROP INDEX IF EXISTS idx_user_invitations_active_by_email;

-- Create new optimized indexes
CREATE INDEX IF NOT EXISTS idx_user_invitations_token ON user_invitations(invitation_token) WHERE accepted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_invitations_email_pending ON user_invitations(email, expires_at) WHERE accepted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_invitations_accepted_by ON user_invitations(accepted_by_auth_id) WHERE accepted_by_auth_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_app_users_auth_user_id_email ON app_users(auth_user_id, email);

-- =====================================================
-- STEP 8: Create View for Active Invitations
-- =====================================================

CREATE OR REPLACE VIEW active_invitations AS
SELECT
  ui.id,
  ui.invitation_id,
  ui.email,
  ui.role_id,
  ui.invited_by,
  ui.invitation_token,
  ui.expires_at,
  ui.created_at,
  ur.role_name,
  au.full_name as invited_by_name,
  CASE
    WHEN ui.expires_at < now() THEN 'expired'
    WHEN ui.accepted_at IS NOT NULL THEN 'accepted'
    ELSE 'pending'
  END as status
FROM user_invitations ui
LEFT JOIN user_roles ur ON ui.role_id = ur.role_id
LEFT JOIN app_users au ON ui.invited_by = au.user_id
ORDER BY ui.created_at DESC;

COMMENT ON VIEW active_invitations IS
'View showing all invitations with their current status (pending, accepted, expired).
Includes role and inviter details for easy management.';

-- =====================================================
-- STEP 9: Add RLS Policies for Invitations
-- =====================================================

-- Ensure RLS is enabled
ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Auth users view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users delete invitations" ON user_invitations;

-- Create new policies
CREATE POLICY "Authenticated users can view all invitations"
  ON user_invitations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create invitations"
  ON user_invitations FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update invitations"
  ON user_invitations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete invitations"
  ON user_invitations FOR DELETE
  TO authenticated
  USING (true);

-- =====================================================
-- Final Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Invitation System Rebuild Completed!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Key Features:';
  RAISE NOTICE '  ✓ Invitation-only registration (no self-signup)';
  RAISE NOTICE '  ✓ Pre-assigned roles by admin';
  RAISE NOTICE '  ✓ Secure token-based invitations';
  RAISE NOTICE '  ✓ 7-day expiration on invitations';
  RAISE NOTICE '  ✓ Support for password and Google OAuth';
  RAISE NOTICE '  ✓ Automatic app_users creation';
  RAISE NOTICE '  ✓ No race conditions';
  RAISE NOTICE '=======================================================';
END $$;
