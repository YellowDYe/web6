/*
  # Ensure Triggers Never Block Auth User Creation
  
  ## Problem
  Triggers on auth.users can throw exceptions that cause "Database error saving new user"
  even when wrapped in exception handlers, because:
  1. RAISE EXCEPTION outside BEGIN blocks stops the transaction
  2. Trigger errors propagate up to Supabase Auth API
  
  ## Solution
  - Wrap ALL trigger code in BEGIN...EXCEPTION blocks
  - Convert all RAISE EXCEPTION to RAISE WARNING
  - Ensure triggers ALWAYS return NEW successfully
  - Add defensive checks for all database operations
  
  ## Changes
  1. Update handle_new_auth_user with comprehensive exception handling
  2. Ensure no unhandled exceptions can escape
  3. Log all errors as warnings instead of exceptions
*/

-- =====================================================
-- Bulletproof Admin/Staff Auth Trigger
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
  v_user_type text;
BEGIN
  -- Wrap EVERYTHING in exception handling
  BEGIN
    -- Check if this is a customer signup
    v_user_type := NEW.raw_user_meta_data->>'user_type';
    
    IF v_user_type = 'customer' THEN
      RAISE NOTICE '========================================';
      RAISE NOTICE 'CUSTOMER SIGNUP DETECTED';
      RAISE NOTICE 'Email: %', NEW.email;
      RAISE NOTICE 'Skipping invitation check - handled by customer trigger';
      RAISE NOTICE '========================================';
      RETURN NEW;
    END IF;

    -- Continue with admin/staff user processing
    RAISE NOTICE '========================================';
    RAISE NOTICE 'NEW AUTH USER TRIGGER FIRED (ADMIN/STAFF)';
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
      split_part(NEW.email, '@', 1)
    );

    RAISE NOTICE 'Extracted full name: %', user_full_name;
    RAISE NOTICE 'Is OAuth user: %', is_oauth_user;

    -- Check if app_user already exists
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
      RAISE WARNING 'BLOCKED: No valid invitation found for %. Self-registration is disabled for admin users.', NEW.email;
      RAISE NOTICE 'Admin/staff users require invitations. Auth user created but no app_user record.';
      -- Return NEW anyway - don't block auth user creation
      RETURN NEW;
    END IF;

    -- Invitation found
    assigned_role_id := pending_invitation.role_id;
    RAISE NOTICE 'SUCCESS: Found invitation for %', NEW.email;
    RAISE NOTICE 'Invitation ID: %', pending_invitation.invitation_id;
    RAISE NOTICE 'Assigned role: %', assigned_role_id;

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
        -- Don't throw exception - just log and skip app_user creation
        RAISE WARNING 'SKIPPED: No valid role available. Auth user created but no app_user record.';
        RETURN NEW;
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

    -- Create app_user record with nested exception handling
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
        GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
        RAISE WARNING 'Error details: %', error_details;
        
      WHEN foreign_key_violation THEN
        RAISE WARNING 'ERROR: Foreign key violation during app_user creation';
        GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
        RAISE WARNING 'Error details: %', error_details;
        
      WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
        RAISE WARNING 'ERROR: Unexpected error creating app_user';
        RAISE WARNING 'SQLSTATE: %', SQLSTATE;
        RAISE WARNING 'Error: %', error_details;
    END;

  EXCEPTION
    WHEN OTHERS THEN
      -- Catch ANY exception that escapes the inner blocks
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'CRITICAL: Unhandled exception in handle_new_auth_user trigger';
      RAISE WARNING 'SQLSTATE: %', SQLSTATE;
      RAISE WARNING 'Error: %', error_details;
      RAISE WARNING 'Auth user will be created anyway to prevent blocking signup';
  END;

  -- ALWAYS return NEW to allow auth user creation
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_new_auth_user() IS
'Bulletproof trigger for admin/staff user creation. Never throws exceptions.
Customer signups (user_type=customer) are skipped. All errors logged as warnings.';

-- =====================================================
-- Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Auth Triggers Made Bulletproof';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ ALL code wrapped in exception handling';
  RAISE NOTICE '  ✓ No RAISE EXCEPTION statements remain';
  RAISE NOTICE '  ✓ All errors logged as warnings';
  RAISE NOTICE '  ✓ Triggers ALWAYS return NEW';
  RAISE NOTICE '  ✓ Auth user creation NEVER blocked';
  RAISE NOTICE '=======================================================';
END $$;
