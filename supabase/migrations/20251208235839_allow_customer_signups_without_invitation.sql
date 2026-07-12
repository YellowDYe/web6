/*
  # Allow Customer Sign-ups Without Invitation

  ## Overview
  Fixes the "Database error saving new user" issue for customer sign-ups by differentiating
  between customer and admin user types in the auth trigger.

  ## Problem
  The handle_new_auth_user trigger was blocking ALL signups that didn't have an invitation.
  This prevented customers from self-registering through the customer portal.

  ## Solution
  - Check for user_type metadata in auth signup
  - If user_type is 'customer', skip invitation requirement
  - If user_type is 'customer', do NOT create app_users record (customers go in customers table)
  - Admin/staff signups still require invitations and create app_users records

  ## Changes
  1. Updated handle_new_auth_user trigger to check user_type metadata
  2. Customers can self-register without invitations
  3. Admin users still require valid invitations
  4. Clear logging for both customer and admin signups
*/

-- =====================================================
-- Update Trigger Function to Support Customer Signups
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
  user_type text;
BEGIN
  -- Log the new auth user
  RAISE NOTICE '========================================';
  RAISE NOTICE 'NEW AUTH USER TRIGGER FIRED';
  RAISE NOTICE 'Email: %', NEW.email;
  RAISE NOTICE 'Auth ID: %', NEW.id;
  RAISE NOTICE 'Provider: %', COALESCE(NEW.raw_app_meta_data->>'provider', 'email');
  
  -- Check user type from metadata
  user_type := COALESCE(NEW.raw_user_meta_data->>'user_type', 'admin');
  RAISE NOTICE 'User Type: %', user_type;
  RAISE NOTICE '========================================';

  -- If this is a customer signup, skip invitation check and app_user creation
  IF user_type = 'customer' THEN
    RAISE NOTICE 'CUSTOMER SIGNUP DETECTED';
    RAISE NOTICE 'Skipping invitation check - customers self-register';
    RAISE NOTICE 'Customer record will be created by application code';
    RAISE NOTICE 'SUCCESS: Customer auth user created, no app_users record needed';
    RAISE NOTICE '========================================';
    RETURN NEW;
  END IF;

  -- For admin/staff users, continue with existing logic
  RAISE NOTICE 'ADMIN/STAFF SIGNUP DETECTED';
  RAISE NOTICE 'Checking for invitation requirement...';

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
    RAISE WARNING 'BLOCKED: No valid invitation found for %. Self-registration is disabled for admin users.', NEW.email;
    RAISE NOTICE 'Checked conditions:';
    RAISE NOTICE '  - Email match: %', NEW.email;
    RAISE NOTICE '  - Not accepted: accepted_at IS NULL';
    RAISE NOTICE '  - Not expired: expires_at > now()';
    
    -- Do NOT create app_user - invitation required for admin users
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
Supports both customer self-registration (no invitation required) and admin/staff signups (invitation required).
Customers are identified by user_type=customer in metadata and skip app_users creation.';

-- Recreate trigger to use updated function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

-- =====================================================
-- Final Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Customer Signup Fix Applied Successfully!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Customers can now self-register without invitations';
  RAISE NOTICE '  ✓ Customer signups detected via user_type=customer metadata';
  RAISE NOTICE '  ✓ Admin/staff signups still require valid invitations';
  RAISE NOTICE '  ✓ Clear logging differentiates customer vs admin signups';
  RAISE NOTICE '';
  RAISE NOTICE 'User Types:';
  RAISE NOTICE '  - customer: Self-registration allowed, no app_users record';
  RAISE NOTICE '  - admin: Invitation required, app_users record created';
  RAISE NOTICE '=======================================================';
END $$;
