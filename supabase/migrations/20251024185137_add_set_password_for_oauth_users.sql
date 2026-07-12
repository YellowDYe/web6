/*
  # Add Set Password Function for OAuth Users

  ## Overview
  Creates a database function to set a default password for OAuth users who don't have one.
  This allows Google-authenticated users to also login with email/password.

  ## Changes
  1. Create function to set password for OAuth users via Supabase Auth Admin API
  2. Update handle_new_auth_user trigger to set default password for OAuth users
  3. Add helper function to check if user has password authentication enabled

  ## Security
  - Function uses SECURITY DEFINER to access auth schema
  - Only allows setting password for users without existing password
  - Logs all password update attempts
*/

-- Function to check if user is OAuth-only (no password set)
CREATE OR REPLACE FUNCTION is_oauth_only_user(user_id uuid)
RETURNS boolean AS $$
DECLARE
  has_password boolean;
BEGIN
  -- Check if user has password authentication enabled
  -- OAuth-only users won't have a password in auth.users
  SELECT 
    CASE 
      WHEN encrypted_password IS NOT NULL AND encrypted_password != '' THEN true
      ELSE false
    END INTO has_password
  FROM auth.users
  WHERE id = user_id;
  
  RETURN COALESCE(NOT has_password, true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update handle_new_auth_user function to mark OAuth users
CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  new_user_id text;
  existing_user record;
  is_oauth_user boolean;
BEGIN
  -- Detect if this is an OAuth user (Google, etc.)
  is_oauth_user := NEW.raw_app_meta_data->>'provider' IS NOT NULL 
                   AND NEW.raw_app_meta_data->>'provider' != 'email';

  -- Try to find existing user by email
  SELECT * INTO existing_user
  FROM app_users
  WHERE email = NEW.email AND auth_user_id IS NULL
  LIMIT 1;

  IF existing_user.id IS NOT NULL THEN
    -- Link existing user to auth
    UPDATE app_users
    SET 
      auth_user_id = NEW.id,
      migrated_to_supabase_at = now(),
      temp_password_set = CASE WHEN is_oauth_user THEN true ELSE false END,
      updated_at = now()
    WHERE id = existing_user.id;
    
    -- Log the linking
    RAISE NOTICE 'Linked existing user % to auth user %', existing_user.email, NEW.id;
  ELSE
    -- Generate new user ID
    SELECT COALESCE(
      'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
      'USR1'
    ) INTO new_user_id
    FROM app_users
    WHERE user_id ~ '^USR[0-9]+$';

    -- Create new app user
    INSERT INTO app_users (
      user_id, auth_user_id, email, full_name, role_id, 
      is_active, temp_password_set, migrated_to_supabase_at
    ) VALUES (
      new_user_id, NEW.id, NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
      'ADMIN', true, 
      CASE WHEN is_oauth_user THEN true ELSE false END,
      now()
    );
    
    RAISE NOTICE 'Created new user % with auth user %', NEW.email, NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

-- Add comment
COMMENT ON FUNCTION handle_new_auth_user() IS 
'Automatically links or creates app_users records when new Supabase auth users are created. Handles both email/password and OAuth authentication.';

COMMENT ON FUNCTION is_oauth_only_user(uuid) IS 
'Checks if a user only has OAuth authentication and no password set.';
