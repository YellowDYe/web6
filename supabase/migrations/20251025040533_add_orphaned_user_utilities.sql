/*
  # Add Orphaned User Utilities
  
  This migration adds database functions to find and fix orphaned users
  (users that exist in auth.users but not in app_users).
  
  ## Functions Created
  1. find_orphaned_auth_users() - Returns list of orphaned users
  2. fix_orphaned_user(auth_user_id) - Creates missing app_users record
*/

-- Function to find orphaned auth users
CREATE OR REPLACE FUNCTION find_orphaned_auth_users()
RETURNS TABLE (
  auth_id uuid,
  email text,
  created_at timestamptz,
  full_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.id as auth_id,
    au.email::text,
    au.created_at,
    COALESCE(
      au.raw_user_meta_data->>'full_name',
      au.raw_user_meta_data->>'name',
      au.email
    )::text as full_name
  FROM auth.users au
  LEFT JOIN app_users apu ON apu.auth_user_id = au.id
  WHERE apu.id IS NULL
  ORDER BY au.created_at DESC;
END;
$$;

COMMENT ON FUNCTION find_orphaned_auth_users() IS
'Finds all Supabase Auth users that do not have a corresponding app_users record';

-- Function to fix an orphaned user by creating their app_users record
CREATE OR REPLACE FUNCTION fix_orphaned_user(p_auth_user_id uuid)
RETURNS TABLE (
  user_id text,
  email text,
  full_name text,
  role_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_user_id text;
  v_auth_user record;
  v_pending_invitation record;
  v_is_oauth_user boolean;
  v_assigned_role_id text;
  v_user_full_name text;
BEGIN
  -- Get auth user details
  SELECT * INTO v_auth_user
  FROM auth.users
  WHERE id = p_auth_user_id;

  IF v_auth_user.id IS NULL THEN
    RAISE EXCEPTION 'Auth user not found with id: %', p_auth_user_id;
  END IF;

  -- Check if user already has app_users record
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_user_id = p_auth_user_id) THEN
    RAISE EXCEPTION 'User already has an app_users record';
  END IF;

  -- Detect if OAuth user
  v_is_oauth_user := v_auth_user.raw_app_meta_data->>'provider' IS NOT NULL
    AND v_auth_user.raw_app_meta_data->>'provider' != 'email';

  -- Extract full name
  v_user_full_name := COALESCE(
    v_auth_user.raw_user_meta_data->>'full_name',
    v_auth_user.raw_user_meta_data->>'name',
    v_auth_user.email
  );

  -- Check for pending invitation
  SELECT * INTO v_pending_invitation
  FROM user_invitations
  WHERE email = v_auth_user.email
    AND accepted_at IS NULL
    AND superseded_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_pending_invitation.id IS NOT NULL THEN
    v_assigned_role_id := v_pending_invitation.role_id;
  ELSE
    v_assigned_role_id := 'customer';
  END IF;

  -- Validate role exists
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = v_assigned_role_id AND is_active = true) THEN
    v_assigned_role_id := 'customer';
  END IF;

  -- Generate new user ID
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(app_users.user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO v_new_user_id
  FROM app_users
  WHERE app_users.user_id ~ '^USR[0-9]+$';

  -- Create app_users record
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
    v_new_user_id,
    p_auth_user_id,
    v_auth_user.email,
    v_user_full_name,
    v_assigned_role_id,
    true,
    CASE WHEN v_is_oauth_user THEN true ELSE false END,
    now(),
    CASE WHEN v_pending_invitation.id IS NOT NULL THEN now() ELSE NULL END
  );

  -- Mark invitation as accepted if applicable
  IF v_pending_invitation.id IS NOT NULL THEN
    UPDATE user_invitations
    SET accepted_at = now()
    WHERE id = v_pending_invitation.id;
  END IF;

  -- Return created user info
  RETURN QUERY
  SELECT 
    v_new_user_id,
    v_auth_user.email::text,
    v_user_full_name,
    v_assigned_role_id;
END;
$$;

COMMENT ON FUNCTION fix_orphaned_user(uuid) IS
'Creates an app_users record for an orphaned Supabase Auth user';

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION find_orphaned_auth_users() TO authenticated;
GRANT EXECUTE ON FUNCTION fix_orphaned_user(uuid) TO authenticated;
