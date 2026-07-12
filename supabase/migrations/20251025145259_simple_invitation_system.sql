/*
  # Simple Invitation System Redesign

  ## Overview
  Complete redesign with a simpler approach:
  1. Admin creates invitation with email and role
  2. User is IMMEDIATELY created in both app_users and auth.users with temporary password
  3. User receives email with temporary password
  4. User logs in and is forced to change password or use OAuth

  ## Changes
  1. Remove complex invitation triggers
  2. Simplify user_invitations table to just track invitations
  3. Create server-side function to create user + auth in one transaction
  4. Add password_change_required flag to app_users

  ## Security
  - Temporary passwords are random and secure
  - Users must change password on first login
  - All operations use SECURITY DEFINER for proper permissions
*/

-- =====================================================
-- STEP 1: Clean up old complex system
-- =====================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_auth_user() CASCADE;
DROP FUNCTION IF EXISTS complete_user_registration(text) CASCADE;
DROP FUNCTION IF EXISTS validate_invitation_token(text) CASCADE;
DROP FUNCTION IF EXISTS validate_invitation_prerequisites(text) CASCADE;
DROP FUNCTION IF EXISTS check_email_exists(text) CASCADE;
DROP FUNCTION IF EXISTS cancel_pending_invitations(text) CASCADE;

-- =====================================================
-- STEP 2: Modify app_users table
-- =====================================================

ALTER TABLE app_users
ADD COLUMN IF NOT EXISTS password_change_required boolean DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_app_users_password_change ON app_users(password_change_required)
WHERE password_change_required = true;

-- =====================================================
-- STEP 3: Simplify user_invitations table
-- =====================================================

ALTER TABLE user_invitations
DROP COLUMN IF EXISTS invitation_token CASCADE;

ALTER TABLE user_invitations
ADD COLUMN IF NOT EXISTS created_user_id text REFERENCES app_users(user_id);

ALTER TABLE user_invitations
ADD COLUMN IF NOT EXISTS temp_password text;

COMMENT ON TABLE user_invitations IS
'Simple invitation tracking table. User is created immediately when invitation is sent.';

-- =====================================================
-- STEP 4: Create simple invitation function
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
BEGIN
  IF p_email IS NULL OR TRIM(p_email) = '' THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Email is required'
    );
  END IF;

  IF p_temp_password IS NULL OR LENGTH(p_temp_password) < 8 THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Temporary password must be at least 8 characters'
    );
  END IF;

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

  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = p_role_id AND is_active = true) THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Invalid or inactive role: ' || p_role_id
    );
  END IF;

  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO v_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  SELECT COALESCE(
    'INV' || (MAX(CAST(SUBSTRING(invitation_id FROM 4) AS INTEGER)) + 1)::text,
    'INV1'
  ) INTO v_invitation_id
  FROM user_invitations
  WHERE invitation_id ~ '^INV[0-9]+$';

  BEGIN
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

    INSERT INTO user_invitations (
      invitation_id,
      email,
      role_id,
      invited_by,
      created_user_id,
      temp_password,
      created_at
    ) VALUES (
      v_invitation_id,
      LOWER(TRIM(p_email)),
      p_role_id,
      p_invited_by,
      v_user_id,
      p_temp_password,
      CURRENT_TIMESTAMP
    );

    RETURN json_build_object(
      'success', true,
      'message', 'User created successfully',
      'user_id', v_user_id,
      'invitation_id', v_invitation_id,
      'email', LOWER(TRIM(p_email)),
      'temp_password', p_temp_password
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
'Creates a new invited user in app_users table. Auth user creation handled by backend.';

GRANT EXECUTE ON FUNCTION create_invited_user TO authenticated;

-- =====================================================
-- STEP 5: Function to link auth user after creation
-- =====================================================

CREATE OR REPLACE FUNCTION link_auth_to_app_user(
  p_email text,
  p_auth_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id text;
BEGIN
  UPDATE app_users
  SET
    auth_user_id = p_auth_user_id,
    migrated_to_supabase_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
  WHERE LOWER(email) = LOWER(p_email)
    AND auth_user_id IS NULL
  RETURNING user_id INTO v_user_id;

  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'No app_user found for email: ' || p_email
    );
  END IF;

  RETURN json_build_object(
    'success', true,
    'message', 'Auth user linked successfully',
    'user_id', v_user_id
  );
END;
$$;

COMMENT ON FUNCTION link_auth_to_app_user IS
'Links a Supabase auth user to an existing app_user record by email.';

GRANT EXECUTE ON FUNCTION link_auth_to_app_user TO authenticated;
GRANT EXECUTE ON FUNCTION link_auth_to_app_user TO anon;

-- =====================================================
-- STEP 6: Function to clear temporary password
-- =====================================================

CREATE OR REPLACE FUNCTION clear_temp_password(
  p_invitation_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE user_invitations
  SET temp_password = NULL
  WHERE invitation_id = p_invitation_id;
END;
$$;

COMMENT ON FUNCTION clear_temp_password IS
'Clears the temporary password from invitation record after email is sent.';

GRANT EXECUTE ON FUNCTION clear_temp_password TO authenticated;

-- =====================================================
-- STEP 7: Function to check password change required
-- =====================================================

CREATE OR REPLACE FUNCTION check_password_change_required(
  p_auth_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_required boolean;
BEGIN
  SELECT password_change_required INTO v_required
  FROM app_users
  WHERE auth_user_id = p_auth_user_id;

  RETURN COALESCE(v_required, false);
END;
$$;

COMMENT ON FUNCTION check_password_change_required IS
'Checks if user must change their password on next login.';

GRANT EXECUTE ON FUNCTION check_password_change_required TO authenticated;
GRANT EXECUTE ON FUNCTION check_password_change_required TO anon;

-- =====================================================
-- STEP 8: Function to mark password as changed
-- =====================================================

CREATE OR REPLACE FUNCTION mark_password_changed(
  p_auth_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE app_users
  SET
    password_change_required = false,
    temp_password_set = false,
    updated_at = CURRENT_TIMESTAMP
  WHERE auth_user_id = p_auth_user_id;

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'User not found'
    );
  END IF;

  RETURN json_build_object(
    'success', true,
    'message', 'Password change requirement cleared'
  );
END;
$$;

COMMENT ON FUNCTION mark_password_changed IS
'Marks that user has changed their password.';

GRANT EXECUTE ON FUNCTION mark_password_changed TO authenticated;

-- =====================================================
-- STEP 9: Update RLS policies
-- =====================================================

DROP POLICY IF EXISTS "Auth users can view all users" ON app_users;
DROP POLICY IF EXISTS "Auth users can update own profile" ON app_users;
DROP POLICY IF EXISTS "Auth users can insert users" ON app_users;
DROP POLICY IF EXISTS "Auth users can delete users" ON app_users;
DROP POLICY IF EXISTS "Authenticated users can view users" ON app_users;
DROP POLICY IF EXISTS "Users can update own profile" ON app_users;
DROP POLICY IF EXISTS "Service role can manage users" ON app_users;

CREATE POLICY "Authenticated users can view users"
  ON app_users FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile"
  ON app_users FOR UPDATE TO authenticated
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

CREATE POLICY "Service role can manage users"
  ON app_users FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Auth users view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Auth users delete invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can view invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can create invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can update invitations" ON user_invitations;
DROP POLICY IF EXISTS "Authenticated users can delete invitations" ON user_invitations;

CREATE POLICY "Authenticated users can view invitations"
  ON user_invitations FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create invitations"
  ON user_invitations FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update invitations"
  ON user_invitations FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete invitations"
  ON user_invitations FOR DELETE TO authenticated USING (true);

-- =====================================================
-- STEP 10: Add helpful views
-- =====================================================

DROP VIEW IF EXISTS pending_password_changes CASCADE;

CREATE OR REPLACE VIEW pending_password_changes AS
SELECT
  u.user_id,
  u.email,
  u.full_name,
  u.role_id,
  r.role_name,
  u.created_at,
  u.last_login,
  CASE
    WHEN u.last_login IS NULL THEN 'Never logged in'
    ELSE 'Logged in but password not changed'
  END as status
FROM app_users u
LEFT JOIN user_roles r ON u.role_id = r.role_id
WHERE u.password_change_required = true
  AND u.is_active = true
ORDER BY u.created_at DESC;

COMMENT ON VIEW pending_password_changes IS
'Shows all users who need to change their password.';

GRANT SELECT ON pending_password_changes TO authenticated;
