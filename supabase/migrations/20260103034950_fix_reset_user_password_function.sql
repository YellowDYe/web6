/*
  # Fix Reset User Password Function
  
  ## Overview
  The previous implementation tried to directly modify auth.users using bcrypt,
  which doesn't work with Supabase Auth's password system. This migration 
  replaces it with a simpler function that just tracks password reset requests.
  
  The actual password reset is now handled by the reset-auth-user-password 
  edge function using Supabase Admin API.
  
  ## Changes
  1. Replace reset_user_password function with tracking-only version
  2. Update function to work with new pending_password_changes table
  3. Update app_users.password_change_required flag
  
  ## Security
  - Function is SECURITY DEFINER to allow updating app_users
  - Only authenticated users can execute
  - Does NOT directly modify auth.users (that's done by edge function)
*/

-- =====================================================
-- Drop old function that tried to use bcrypt
-- =====================================================

DROP FUNCTION IF EXISTS reset_user_password(TEXT, TEXT);

-- =====================================================
-- Create new simplified function for tracking password resets
-- =====================================================

CREATE OR REPLACE FUNCTION track_password_reset_request(
  p_email TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
BEGIN
  -- Check if user exists in app_users
  SELECT user_id INTO v_user_id
  FROM app_users
  WHERE LOWER(email) = LOWER(p_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Usuario no encontrado'
    );
  END IF;

  -- Update app_users to mark password change required
  UPDATE app_users
  SET 
    password_change_required = true,
    temp_password_set = true,
    updated_at = now()
  WHERE LOWER(email) = LOWER(p_email);

  -- Track in pending_password_changes table
  INSERT INTO pending_password_changes (email, created_at, updated_at)
  VALUES (LOWER(TRIM(p_email)), now(), now())
  ON CONFLICT (email)
  DO UPDATE SET updated_at = now();

  RETURN json_build_object(
    'success', true,
    'message', 'Password reset tracked successfully',
    'user_id', v_user_id
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Error tracking password reset: ' || SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION track_password_reset_request IS
'Tracks that a password reset has been requested for a user. Does not actually reset the password - that is done by the reset-auth-user-password edge function.';

GRANT EXECUTE ON FUNCTION track_password_reset_request(TEXT) TO authenticated;

-- =====================================================
-- Create helper function to clear password change requirement
-- =====================================================

CREATE OR REPLACE FUNCTION clear_password_change_requirement(
  p_email TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update app_users to clear password change flag
  UPDATE app_users
  SET 
    password_change_required = false,
    temp_password_set = false,
    updated_at = now()
  WHERE LOWER(email) = LOWER(p_email);

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'User not found'
    );
  END IF;

  -- Remove from pending_password_changes
  DELETE FROM pending_password_changes
  WHERE LOWER(email) = LOWER(p_email);

  RETURN json_build_object(
    'success', true,
    'message', 'Password change requirement cleared'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Error clearing password requirement: ' || SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION clear_password_change_requirement IS
'Clears the password change requirement for a user after they have successfully changed their password.';

GRANT EXECUTE ON FUNCTION clear_password_change_requirement(TEXT) TO authenticated;