-- Fix: Both overloads of clear_password_change_requirement reference a non-existent
-- 'temp_password' column. The correct column is 'temp_password_set' (boolean).

-- Drop both overloads
DROP FUNCTION IF EXISTS clear_password_change_requirement(text);
DROP FUNCTION IF EXISTS clear_password_change_requirement(uuid);

-- Recreate: overload that takes an email
CREATE OR REPLACE FUNCTION clear_password_change_requirement(p_email text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_user_id uuid;
BEGIN
  SELECT auth_user_id INTO v_auth_user_id
  FROM app_users
  WHERE email = p_email
  LIMIT 1;

  IF v_auth_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'message', 'User not found');
  END IF;

  UPDATE app_users
  SET password_change_required = false, temp_password_set = false
  WHERE auth_user_id = v_auth_user_id;

  RETURN json_build_object('success', true);
END;
$$;

-- Recreate: overload that takes a uuid
CREATE OR REPLACE FUNCTION clear_password_change_requirement(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET password_change_required = false, temp_password_set = false
  WHERE auth_user_id = p_user_id;
END;
$$;

-- Unblock the currently stuck user
UPDATE app_users
SET password_change_required = false, temp_password_set = false
WHERE email = 'magagonzalezg@gmail.com';
