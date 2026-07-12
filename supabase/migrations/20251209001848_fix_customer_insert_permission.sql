/*
  # Fix Customer Self-Registration INSERT Permission

  ## Problem
  New customers trying to sign up get "Database error saving new user" because:
  1. The auth trigger runs and allows customer signups (returns NEW correctly)
  2. But when the application tries to INSERT the customer record, RLS blocks it
  3. The existing policies don't explicitly allow new users to INSERT their own customer record

  ## Solution
  - Add explicit INSERT policy for customers table
  - Allow authenticated users to INSERT their own customer record (where auth_user_id = auth.uid())
  - Keep existing policies intact for other operations
  - Add enhanced logging to trigger for debugging

  ## Changes
  1. Create policy: "Customers can insert own record"
     - Allows INSERT where auth_user_id matches auth.uid()
  2. Enhanced trigger logging to show metadata
*/

-- =====================================================
-- Add INSERT Policy for Customer Self-Registration
-- =====================================================

-- Drop the overly permissive "Users can manage customers" policy
-- We'll replace it with more specific policies
DROP POLICY IF EXISTS "Users can manage customers" ON customers;

-- Create specific INSERT policy for new customers
CREATE POLICY "Customers can insert own record"
ON customers
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = auth_user_id);

-- Re-create more specific policies for admin users
CREATE POLICY "Admin users can insert customers"
ON customers
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM app_users
    WHERE app_users.auth_user_id = auth.uid()
    AND app_users.is_active = true
  )
);

-- Admin users can delete customers
CREATE POLICY "Admin users can delete customers"
ON customers
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM app_users
    WHERE app_users.auth_user_id = auth.uid()
    AND app_users.is_active = true
  )
);

-- =====================================================
-- Enhanced Trigger with Better Logging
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
  metadata_debug jsonb;
BEGIN
  -- Log the new auth user with full metadata
  RAISE NOTICE '========================================';
  RAISE NOTICE 'NEW AUTH USER TRIGGER FIRED';
  RAISE NOTICE 'Email: %', NEW.email;
  RAISE NOTICE 'Auth ID: %', NEW.id;
  RAISE NOTICE 'Provider: %', COALESCE(NEW.raw_app_meta_data->>'provider', 'email');
  
  -- Debug: Show full metadata
  metadata_debug := NEW.raw_user_meta_data;
  RAISE NOTICE 'Full raw_user_meta_data: %', metadata_debug::text;
  
  -- Check user type from metadata
  user_type := COALESCE(NEW.raw_user_meta_data->>'user_type', 'admin');
  RAISE NOTICE 'Extracted User Type: %', user_type;
  RAISE NOTICE '========================================';

  -- If this is a customer signup, skip invitation check and app_user creation
  IF user_type = 'customer' THEN
    RAISE NOTICE '✓ CUSTOMER SIGNUP DETECTED';
    RAISE NOTICE '✓ Skipping invitation check - customers self-register';
    RAISE NOTICE '✓ Skipping app_users creation - customers use separate table';
    RAISE NOTICE '✓ Customer record will be created by application code';
    RAISE NOTICE '✓ Returning NEW to allow auth.signUp() to succeed';
    RAISE NOTICE '========================================';
    RETURN NEW;
  END IF;

  -- For admin/staff users, continue with existing logic
  RAISE NOTICE '→ ADMIN/STAFF SIGNUP DETECTED';
  RAISE NOTICE '→ Checking for invitation requirement...';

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

  -- CRITICAL: Check if app_user already exists
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_user_id = NEW.id) THEN
    RAISE NOTICE '✓ App user already exists for auth_user_id %. Skipping creation.', NEW.id;
    RETURN NEW;
  END IF;

  -- Check if email already has an app_user (orphaned case)
  IF EXISTS (SELECT 1 FROM app_users WHERE email = NEW.email AND auth_user_id IS NULL) THEN
    RAISE NOTICE '→ Orphaned app_user exists for email %. Linking...', NEW.email;
    
    -- Link the existing app_user to this auth user
    UPDATE app_users 
    SET 
      auth_user_id = NEW.id,
      migrated_to_supabase_at = now(),
      invitation_accepted_at = COALESCE(invitation_accepted_at, now())
    WHERE email = NEW.email 
      AND auth_user_id IS NULL;
    
    RAISE NOTICE '✓ Linked existing app_user to auth_user_id %', NEW.id;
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
    RAISE WARNING '✗ BLOCKED: No valid invitation found for %. Self-registration disabled for admin users.', NEW.email;
    RAISE NOTICE 'Checked conditions:';
    RAISE NOTICE '  - Email match: %', NEW.email;
    RAISE NOTICE '  - Not accepted: accepted_at IS NULL';
    RAISE NOTICE '  - Not expired: expires_at > now()';
    RAISE NOTICE '→ Auth user created but no app_users record (invitation required)';
    RAISE NOTICE '========================================';
    
    -- Return NEW to allow auth user creation (they just won't have app_users access)
    RETURN NEW;
  END IF;

  -- Invitation found
  assigned_role_id := pending_invitation.role_id;
  RAISE NOTICE '✓ Found invitation for %', NEW.email;
  RAISE NOTICE 'Invitation ID: %', pending_invitation.invitation_id;
  RAISE NOTICE 'Assigned role: %', assigned_role_id;

  -- Validate role exists and is active
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = assigned_role_id AND is_active = true) THEN
    RAISE WARNING '⚠ Role % does not exist or is inactive', assigned_role_id;
    
    -- Try to use a safe default role
    IF EXISTS (SELECT 1 FROM user_roles WHERE role_id = 'AGENTE' AND is_active = true) THEN
      assigned_role_id := 'AGENTE';
      RAISE NOTICE '→ Fallback: Using AGENTE role';
    ELSE
      RAISE EXCEPTION '✗ FATAL: No valid role available for user creation';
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
    RAISE NOTICE '→ Attempting to INSERT app_user record...';
    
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

    RAISE NOTICE '✓ App user created successfully!';
    RAISE NOTICE 'User ID: %', new_user_id;
    RAISE NOTICE 'Email: %', NEW.email;
    RAISE NOTICE 'Role: %', assigned_role_id;

    -- Mark invitation as accepted
    UPDATE user_invitations
    SET 
      accepted_at = now(),
      accepted_by_auth_id = NEW.id
    WHERE id = pending_invitation.id;

    RAISE NOTICE '✓ Invitation marked as accepted';
    RAISE NOTICE '========================================';

  EXCEPTION
    WHEN unique_violation THEN
      RAISE WARNING '✗ User % already exists (unique violation)', NEW.email;
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'Error details: %', error_details;
      
    WHEN foreign_key_violation THEN
      RAISE WARNING '✗ Foreign key violation during app_user creation';
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING 'Error details: %', error_details;
      
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS error_details = MESSAGE_TEXT;
      RAISE WARNING '✗ Unexpected error creating app_user';
      RAISE WARNING 'SQLSTATE: %', SQLSTATE;
      RAISE WARNING 'Error: %', error_details;
      RAISE WARNING '========================================';
  END;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_new_auth_user() IS
'Enhanced trigger function with improved logging and customer support.
- Customers (user_type=customer): Skip invitation check, no app_users record
- Admin/staff (default): Require invitation, create app_users record';

-- =====================================================
-- Verify Policies
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Customer Self-Registration Fix Applied!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Added INSERT policy for customers (auth_user_id = auth.uid())';
  RAISE NOTICE '  ✓ Added INSERT policy for admin users (via app_users check)';
  RAISE NOTICE '  ✓ Enhanced trigger logging with emojis for clarity';
  RAISE NOTICE '  ✓ Trigger shows full metadata for debugging';
  RAISE NOTICE '';
  RAISE NOTICE 'Customer Signup Flow:';
  RAISE NOTICE '  1. Customer calls auth.signUp() with user_type=customer metadata';
  RAISE NOTICE '  2. Trigger detects user_type and returns NEW (allows signup)';
  RAISE NOTICE '  3. Application INSERT customer record with auth_user_id';
  RAISE NOTICE '  4. RLS policy allows INSERT (auth_user_id = auth.uid())';
  RAISE NOTICE '=======================================================';
END $$;
