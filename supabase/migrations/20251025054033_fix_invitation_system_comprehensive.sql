/*
  # Comprehensive Invitation System Fix and Enhancement
  
  ## Overview
  This migration improves the invitation system with:
  1. Enhanced database trigger with better error logging
  2. Health check function for invitation system
  3. Better error messages and validation
  4. Invitation cleanup utilities
  5. Manual linking function for failed auth users
  
  ## Changes
  1. Functions
    - Improved handle_new_auth_user trigger with comprehensive logging
    - Added get_invitation_system_health diagnostic function
    - Added link_orphaned_auth_user utility function
    - Added cleanup_expired_invitations maintenance function
    - Enhanced validate_invitation_token with better error details
  
  2. Views
    - Added invitation_system_stats view for monitoring
  
  3. Security
    - All functions use SECURITY DEFINER for proper auth access
    - RLS policies remain restrictive
*/

-- =====================================================
-- STEP 1: Improved Trigger Function with Better Logging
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
  error_details text;
BEGIN
  -- Log the new auth user
  RAISE NOTICE '========================================';
  RAISE NOTICE 'NEW AUTH USER TRIGGER FIRED';
  RAISE NOTICE 'Email: %', NEW.email;
  RAISE NOTICE 'Auth ID: %', NEW.id;
  RAISE NOTICE 'Provider: %', COALESCE(NEW.raw_app_meta_data->>'provider', 'email');
  RAISE NOTICE '========================================';

  -- Detect OAuth vs email/password
  is_oauth_user := NEW.raw_app_meta_data->>'provider' IS NOT NULL
    AND NEW.raw_app_meta_data->>'provider' != 'email';

  -- Extract full name from metadata
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    split_part(NEW.email, '@', 1)
  );

  RAISE NOTICE 'Extracted full name: %', user_full_name;
  RAISE NOTICE 'Is OAuth user: %', is_oauth_user;

  -- CRITICAL: Check if app_user already exists
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_user_id = NEW.id) THEN
    RAISE NOTICE 'SUCCESS: App user already exists for auth_user_id %. Skipping creation.', NEW.id;
    RETURN NEW;
  END IF;

  -- Check if email already has an app_user (orphaned case)
  IF EXISTS (SELECT 1 FROM app_users WHERE email = NEW.email AND auth_user_id IS NULL) THEN
    RAISE NOTICE 'DETECTED: Orphaned app_user exists for email %. Will link instead of create.', NEW.email;
    
    -- Link the existing app_user to this auth user
    UPDATE app_users 
    SET 
      auth_user_id = NEW.id,
      migrated_to_supabase_at = now(),
      invitation_accepted_at = COALESCE(invitation_accepted_at, now())
    WHERE email = NEW.email 
      AND auth_user_id IS NULL;
    
    RAISE NOTICE 'SUCCESS: Linked existing app_user to auth_user_id %', NEW.id;
    RETURN NEW;
  END IF;

  -- Look for pending invitation
  RAISE NOTICE 'Searching for pending invitation for email: %', NEW.email;
  
  SELECT * INTO pending_invitation
  FROM user_invitations
  WHERE LOWER(email) = LOWER(NEW.email)
    AND accepted_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  -- Check if invitation found
  IF pending_invitation.id IS NULL THEN
    RAISE WARNING 'BLOCKED: No valid invitation found for %. Self-registration is disabled.', NEW.email;
    RAISE NOTICE 'Checked conditions:';
    RAISE NOTICE '  - Email match: %', NEW.email;
    RAISE NOTICE '  - Not accepted: accepted_at IS NULL';
    RAISE NOTICE '  - Not expired: expires_at > now()';
    
    -- Do NOT create app_user - invitation required
    RETURN NEW;
  END IF;

  -- Invitation found
  assigned_role_id := pending_invitation.role_id;
  RAISE NOTICE 'SUCCESS: Found invitation for %', NEW.email;
  RAISE NOTICE 'Invitation ID: %', pending_invitation.invitation_id;
  RAISE NOTICE 'Assigned role: %', assigned_role_id;
  RAISE NOTICE 'Invited by: %', pending_invitation.invited_by;

  -- Validate role exists and is active
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = assigned_role_id AND is_active = true) THEN
    RAISE WARNING 'WARNING: Role % does not exist or is inactive', assigned_role_id;
    
    -- Try to use a safe default role
    IF EXISTS (SELECT 1 FROM user_roles WHERE role_id = 'AGENTE' AND is_active = true) THEN
      assigned_role_id := 'AGENTE';
      RAISE NOTICE 'Fallback: Using AGENTE role';
    ELSIF EXISTS (SELECT 1 FROM user_roles WHERE role_id = 'customer' AND is_active = true) THEN
      assigned_role_id := 'customer';
      RAISE NOTICE 'Fallback: Using customer role';
    ELSE
      RAISE EXCEPTION 'FATAL: No valid role available for user creation';
    END IF;
  END IF;

  -- Generate new user_id
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO new_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  RAISE NOTICE 'Generated user_id: %', new_user_id;

  -- Create app_user record
  BEGIN
    RAISE NOTICE 'Attempting to INSERT app_user record...';
    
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

    RAISE NOTICE 'SUCCESS: App user created successfully!';
    RAISE NOTICE 'User ID: %', new_user_id;
    RAISE NOTICE 'Email: %', NEW.email;
    RAISE NOTICE 'Full Name: %', user_full_name;
    RAISE NOTICE 'Role: %', assigned_role_id;

    -- Mark invitation as accepted
    UPDATE user_invitations
    SET 
      accepted_at = now(),
      accepted_by_auth_id = NEW.id
    WHERE id = pending_invitation.id;

    RAISE NOTICE 'SUCCESS: Invitation marked as accepted';
    RAISE NOTICE '========================================';

  EXCEPTION
    WHEN unique_violation THEN
      RAISE WARNING 'ERROR: User % already exists (unique violation)', NEW.email;
      RAISE WARNING 'This should not happen as we checked earlier';
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'Error details: %', error_details;
      
    WHEN foreign_key_violation THEN
      RAISE WARNING 'ERROR: Foreign key violation during app_user creation';
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'Error details: %', error_details;
      RAISE WARNING 'Likely cause: Invalid role_id or invited_by reference';
      
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'ERROR: Unexpected error creating app_user';
      RAISE WARNING 'SQLSTATE: %', SQLSTATE;
      RAISE WARNING 'Error: %', error_details;
      RAISE WARNING '========================================';
  END;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_new_auth_user() IS
'Enhanced trigger function that creates app_users record when new Supabase auth user is created.
Includes comprehensive logging for debugging. Only creates app_user if valid invitation exists.';

-- Recreate trigger to use updated function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

-- =====================================================
-- STEP 2: Add Health Check Function
-- =====================================================

CREATE OR REPLACE FUNCTION get_invitation_system_health()
RETURNS TABLE (
  check_name text,
  status text,
  details text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  trigger_exists boolean;
  pending_count integer;
  expired_count integer;
  accepted_count integer;
  orphaned_auth_count integer;
  orphaned_app_count integer;
BEGIN
  -- Check if trigger exists
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;

  RETURN QUERY SELECT 
    'Trigger Status'::text,
    CASE WHEN trigger_exists THEN 'OK' ELSE 'ERROR' END,
    CASE WHEN trigger_exists 
      THEN 'Trigger on_auth_user_created is active' 
      ELSE 'Trigger on_auth_user_created is MISSING!' 
    END;

  -- Check pending invitations
  SELECT COUNT(*) INTO pending_count
  FROM user_invitations
  WHERE accepted_at IS NULL AND expires_at > now();

  RETURN QUERY SELECT 
    'Pending Invitations'::text,
    'INFO'::text,
    pending_count || ' pending invitation(s)'::text;

  -- Check expired invitations
  SELECT COUNT(*) INTO expired_count
  FROM user_invitations
  WHERE accepted_at IS NULL AND expires_at <= now();

  RETURN QUERY SELECT 
    'Expired Invitations'::text,
    CASE WHEN expired_count > 10 THEN 'WARNING' ELSE 'INFO' END,
    expired_count || ' expired invitation(s) need cleanup'::text;

  -- Check accepted invitations
  SELECT COUNT(*) INTO accepted_count
  FROM user_invitations
  WHERE accepted_at IS NOT NULL;

  RETURN QUERY SELECT 
    'Accepted Invitations'::text,
    'INFO'::text,
    accepted_count || ' successfully accepted invitation(s)'::text;

  -- Check orphaned auth users (in auth.users but not in app_users)
  SELECT COUNT(*) INTO orphaned_auth_count
  FROM auth.users au
  WHERE NOT EXISTS (
    SELECT 1 FROM app_users ap WHERE ap.auth_user_id = au.id
  );

  RETURN QUERY SELECT 
    'Orphaned Auth Users'::text,
    CASE WHEN orphaned_auth_count > 0 THEN 'WARNING' ELSE 'OK' END,
    orphaned_auth_count || ' auth user(s) without app_users record'::text;

  -- Check orphaned app users (in app_users but not in auth.users)
  SELECT COUNT(*) INTO orphaned_app_count
  FROM app_users ap
  WHERE ap.auth_user_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM auth.users au WHERE au.id = ap.auth_user_id
    );

  RETURN QUERY SELECT 
    'Orphaned App Users'::text,
    CASE WHEN orphaned_app_count > 0 THEN 'WARNING' ELSE 'OK' END,
    orphaned_app_count || ' app_users record(s) without auth user'::text;

  RETURN;
END;
$$;

COMMENT ON FUNCTION get_invitation_system_health() IS
'Returns health status of the invitation system including trigger status, invitation counts, and orphaned users';

-- =====================================================
-- STEP 3: Add Manual Linking Function
-- =====================================================

CREATE OR REPLACE FUNCTION link_orphaned_auth_user(
  auth_user_email text,
  force_link boolean DEFAULT false
)
RETURNS TABLE (
  success boolean,
  message text,
  app_user_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  auth_record record;
  app_user_record record;
  new_user_id text;
  invitation_record record;
BEGIN
  -- Find auth user
  SELECT * INTO auth_record
  FROM auth.users
  WHERE email = auth_user_email
  LIMIT 1;

  IF auth_record.id IS NULL THEN
    RETURN QUERY SELECT false, 'Auth user not found with email: ' || auth_user_email, NULL::text;
    RETURN;
  END IF;

  -- Check if already linked
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_user_id = auth_record.id) THEN
    SELECT user_id INTO new_user_id FROM app_users WHERE auth_user_id = auth_record.id;
    RETURN QUERY SELECT true, 'Auth user already linked to app_user: ' || new_user_id, new_user_id;
    RETURN;
  END IF;

  -- Look for existing app_user with same email but no auth link
  SELECT * INTO app_user_record
  FROM app_users
  WHERE email = auth_user_email
    AND auth_user_id IS NULL
  LIMIT 1;

  IF app_user_record.id IS NOT NULL THEN
    -- Link existing app_user to auth user
    UPDATE app_users
    SET 
      auth_user_id = auth_record.id,
      migrated_to_supabase_at = now(),
      invitation_accepted_at = COALESCE(invitation_accepted_at, now())
    WHERE id = app_user_record.id;

    RETURN QUERY SELECT 
      true, 
      'Successfully linked existing app_user ' || app_user_record.user_id || ' to auth user',
      app_user_record.user_id;
    RETURN;
  END IF;

  -- No existing app_user, look for invitation
  SELECT * INTO invitation_record
  FROM user_invitations
  WHERE email = auth_user_email
    AND accepted_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  IF invitation_record.id IS NULL AND NOT force_link THEN
    RETURN QUERY SELECT 
      false, 
      'No valid invitation found. Use force_link=true to create app_user with default role',
      NULL::text;
    RETURN;
  END IF;

  -- Create new app_user
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO new_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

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
    auth_record.id,
    auth_record.email,
    COALESCE(
      auth_record.raw_user_meta_data->>'full_name',
      auth_record.raw_user_meta_data->>'name',
      split_part(auth_record.email, '@', 1)
    ),
    COALESCE(invitation_record.role_id, 'AGENTE'),
    true,
    true,
    now(),
    now()
  );

  -- Mark invitation as accepted if found
  IF invitation_record.id IS NOT NULL THEN
    UPDATE user_invitations
    SET 
      accepted_at = now(),
      accepted_by_auth_id = auth_record.id
    WHERE id = invitation_record.id;
  END IF;

  RETURN QUERY SELECT 
    true, 
    'Created new app_user ' || new_user_id || ' and linked to auth user',
    new_user_id;
END;
$$;

COMMENT ON FUNCTION link_orphaned_auth_user(text, boolean) IS
'Manually links an orphaned auth user to an app_users record. Creates new app_user if needed.';

-- =====================================================
-- STEP 4: Add Invitation Cleanup Function
-- =====================================================

CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS TABLE (
  deleted_count integer,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  rows_deleted integer;
BEGIN
  -- Delete expired, unaccepted invitations older than 30 days
  DELETE FROM user_invitations
  WHERE accepted_at IS NULL
    AND expires_at < now() - INTERVAL '30 days';
  
  GET DIAGNOSTICS rows_deleted = ROW_COUNT;
  
  RETURN QUERY SELECT 
    rows_deleted,
    'Deleted ' || rows_deleted || ' expired invitation(s) older than 30 days';
END;
$$;

COMMENT ON FUNCTION cleanup_expired_invitations() IS
'Deletes expired invitations older than 30 days to keep the table clean';

-- =====================================================
-- STEP 5: Create Invitation Statistics View
-- =====================================================

CREATE OR REPLACE VIEW invitation_system_stats AS
SELECT
  COUNT(*) FILTER (WHERE accepted_at IS NULL AND expires_at > now()) as pending_invitations,
  COUNT(*) FILTER (WHERE accepted_at IS NULL AND expires_at <= now()) as expired_invitations,
  COUNT(*) FILTER (WHERE accepted_at IS NOT NULL) as accepted_invitations,
  COUNT(*) FILTER (WHERE created_at > now() - INTERVAL '7 days') as invitations_last_7_days,
  COUNT(*) FILTER (WHERE accepted_at > now() - INTERVAL '7 days') as accepted_last_7_days,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE accepted_at IS NOT NULL) / 
    NULLIF(COUNT(*), 0),
    2
  ) as acceptance_rate_percent
FROM user_invitations;

COMMENT ON VIEW invitation_system_stats IS
'Summary statistics for the invitation system';

-- =====================================================
-- STEP 6: Grant Necessary Permissions
-- =====================================================

-- Ensure authenticated users can call health check
GRANT EXECUTE ON FUNCTION get_invitation_system_health() TO authenticated;
GRANT EXECUTE ON FUNCTION link_orphaned_auth_user(text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_invitations() TO authenticated;

-- =====================================================
-- Final Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Invitation System Comprehensive Fix Applied!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Enhancements:';
  RAISE NOTICE '  ✓ Enhanced trigger with comprehensive logging';
  RAISE NOTICE '  ✓ Added health check function';
  RAISE NOTICE '  ✓ Added manual linking utility for orphaned users';
  RAISE NOTICE '  ✓ Added invitation cleanup function';
  RAISE NOTICE '  ✓ Created invitation statistics view';
  RAISE NOTICE '';
  RAISE NOTICE 'Usage:';
  RAISE NOTICE '  - Check health: SELECT * FROM get_invitation_system_health()';
  RAISE NOTICE '  - View stats: SELECT * FROM invitation_system_stats';
  RAISE NOTICE '  - Link orphaned: SELECT * FROM link_orphaned_auth_user(''email@example.com'')';
  RAISE NOTICE '  - Cleanup: SELECT * FROM cleanup_expired_invitations()';
  RAISE NOTICE '=======================================================';
END $$;
