/*
  # Fix User Invitations expires_at Constraint Issue

  ## Overview
  This migration fixes the NOT NULL constraint violation on the expires_at column
  in the user_invitations table by updating the create_invited_user function to
  properly set an expiration date when creating invitations.

  ## Changes
  1. Update create_invited_user function to include expires_at in the INSERT
  2. Set default expiration to 7 days from creation
  3. Ensure all existing invitations have valid expires_at values

  ## Security
  - Function uses SECURITY DEFINER for proper permissions
  - Maintains existing RLS policies
*/

-- =====================================================
-- STEP 1: Set expires_at for any existing records without it
-- =====================================================

-- This handles any edge case where records might exist without expires_at
-- (Though they shouldn't due to the NOT NULL constraint)
UPDATE user_invitations
SET expires_at = created_at + INTERVAL '7 days'
WHERE expires_at IS NULL;

-- =====================================================
-- STEP 2: Update create_invited_user function
-- =====================================================

CREATE OR REPLACE FUNCTION create_invited_user(
  p_email text,
  p_full_name text,
  p_role_id text,
  p_invited_by text,
  p_temp_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_user_id uuid;
  v_user_id text;
  v_invitation_id text;
  v_existing_user record;
  v_expires_at timestamptz;
BEGIN
  -- Validate email
  IF p_email IS NULL OR TRIM(p_email) = '' THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Email is required'
    );
  END IF;

  -- Validate password
  IF p_temp_password IS NULL OR LENGTH(p_temp_password) < 8 THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Temporary password must be at least 8 characters'
    );
  END IF;

  -- Check if auth user already exists
  SELECT id INTO v_auth_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(p_email)
  LIMIT 1;

  IF v_auth_user_id IS NOT NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'User already exists in authentication system'
    );
  END IF;

  -- Check if app user already exists
  SELECT * INTO v_existing_user
  FROM app_users
  WHERE LOWER(email) = LOWER(p_email)
  LIMIT 1;

  IF v_existing_user.id IS NOT NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'User already exists in application'
    );
  END IF;

  -- Validate role
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = p_role_id AND is_active = true) THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Invalid or inactive role: ' || p_role_id
    );
  END IF;

  -- Generate user_id
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO v_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  -- Generate invitation_id
  SELECT COALESCE(
    'INV' || (MAX(CAST(SUBSTRING(invitation_id FROM 4) AS INTEGER)) + 1)::text,
    'INV1'
  ) INTO v_invitation_id
  FROM user_invitations
  WHERE invitation_id ~ '^INV[0-9]+$';

  -- Set expiration date (7 days from now)
  v_expires_at := CURRENT_TIMESTAMP + INTERVAL '7 days';

  BEGIN
    -- Create app_users record
    INSERT INTO app_users (
      user_id,
      email,
      full_name,
      role_id,
      is_active,
      password_change_required,
      temp_password_set,
      created_at,
      updated_at
    ) VALUES (
      v_user_id,
      LOWER(TRIM(p_email)),
      TRIM(p_full_name),
      p_role_id,
      true,
      true,
      true,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );

    -- Create user_invitations record with expires_at
    INSERT INTO user_invitations (
      invitation_id,
      email,
      role_id,
      invited_by,
      created_user_id,
      temp_password,
      expires_at,
      created_at
    ) VALUES (
      v_invitation_id,
      LOWER(TRIM(p_email)),
      p_role_id,
      p_invited_by,
      v_user_id,
      p_temp_password,
      v_expires_at,
      CURRENT_TIMESTAMP
    );

    RETURN json_build_object(
      'success', true,
      'message', 'User created successfully',
      'user_id', v_user_id,
      'invitation_id', v_invitation_id,
      'email', LOWER(TRIM(p_email)),
      'temp_password', p_temp_password,
      'expires_at', v_expires_at
    );

  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Error creating user: ' || SQLERRM
    );
  END;
END;
$$;

COMMENT ON FUNCTION create_invited_user IS
'Creates a new invited user in app_users table and generates invitation with 7-day expiration. Auth user creation handled by backend.';

-- Ensure proper permissions
GRANT EXECUTE ON FUNCTION create_invited_user TO authenticated;

-- =====================================================
-- STEP 3: Verify the fix
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Invitation expires_at Constraint Fix Applied!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Updated create_invited_user to include expires_at';
  RAISE NOTICE '  ✓ Default expiration set to 7 days';
  RAISE NOTICE '  ✓ All existing invitations updated if needed';
  RAISE NOTICE '';
  RAISE NOTICE 'Invitations will now expire 7 days after creation.';
  RAISE NOTICE '=======================================================';
END $$;
