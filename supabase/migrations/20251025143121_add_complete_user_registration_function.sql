/*
  # Add Complete User Registration Helper Function
  
  ## Purpose
  Provides a way to manually complete user registration when the trigger fails
  during supabase.auth.signUp(). This function can be called from the frontend
  to create the app_users record for an existing auth user.
  
  ## Usage
  Called from AcceptInvitation page after a failed signup to complete the registration
  
  ## Security
  - Uses SECURITY DEFINER to bypass RLS
  - Only creates app_users for users with valid invitations
  - Validates all data before creation
*/

CREATE OR REPLACE FUNCTION complete_user_registration(
  user_email text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  auth_record record;
  invitation_record record;
  existing_app_user record;
  new_user_id text;
  assigned_role_id text;
  user_full_name text;
  result json;
BEGIN
  RAISE NOTICE 'complete_user_registration called for: %', user_email;
  
  -- Find auth user
  SELECT * INTO auth_record
  FROM auth.users
  WHERE LOWER(email) = LOWER(user_email)
  LIMIT 1;

  IF auth_record.id IS NULL THEN
    result := json_build_object(
      'success', false,
      'message', 'No auth user found with email: ' || user_email,
      'user_id', null,
      'auth_user_id', null
    );
    RETURN result;
  END IF;

  RAISE NOTICE 'Found auth user: %', auth_record.id;

  -- Check if app_user already exists
  SELECT * INTO existing_app_user
  FROM app_users
  WHERE auth_user_id = auth_record.id OR LOWER(email) = LOWER(user_email)
  LIMIT 1;

  IF existing_app_user.id IS NOT NULL THEN
    -- Just link if not linked
    IF existing_app_user.auth_user_id IS NULL THEN
      RAISE NOTICE 'Linking orphaned app_user to auth user';
      
      UPDATE app_users
      SET 
        auth_user_id = auth_record.id,
        migrated_to_supabase_at = now(),
        invitation_accepted_at = COALESCE(invitation_accepted_at, now()),
        updated_at = now()
      WHERE id = existing_app_user.id;
      
      result := json_build_object(
        'success', true,
        'message', 'Successfully linked existing app_user to auth user',
        'user_id', existing_app_user.user_id,
        'auth_user_id', auth_record.id
      );
      RETURN result;
    ELSE
      RAISE NOTICE 'User registration already complete';
      
      result := json_build_object(
        'success', true,
        'message', 'User registration already complete',
        'user_id', existing_app_user.user_id,
        'auth_user_id', auth_record.id
      );
      RETURN result;
    END IF;
  END IF;

  RAISE NOTICE 'No app_user found, checking for invitation';

  -- Look for invitation
  SELECT * INTO invitation_record
  FROM user_invitations
  WHERE LOWER(email) = LOWER(user_email)
    AND accepted_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  IF invitation_record.id IS NULL THEN
    RAISE WARNING 'No valid invitation found';
    
    result := json_build_object(
      'success', false,
      'message', 'No valid invitation found for this email. Please contact administrator.',
      'user_id', null,
      'auth_user_id', null
    );
    RETURN result;
  END IF;

  RAISE NOTICE 'Found invitation: %', invitation_record.invitation_id;

  -- Validate role
  assigned_role_id := invitation_record.role_id;
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = assigned_role_id AND is_active = true) THEN
    RAISE WARNING 'Role % not found, using AGENTE as default', assigned_role_id;
    assigned_role_id := 'AGENTE';
  END IF;

  -- Generate user_id
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO new_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  RAISE NOTICE 'Generated user_id: %', new_user_id;

  -- Get full name
  user_full_name := COALESCE(
    auth_record.raw_user_meta_data->>'full_name',
    auth_record.raw_user_meta_data->>'name',
    split_part(auth_record.email, '@', 1)
  );

  RAISE NOTICE 'Creating app_user with name: %', user_full_name;

  -- Create app_user
  BEGIN
    INSERT INTO app_users (
      user_id,
      auth_user_id,
      email,
      full_name,
      role_id,
      is_active,
      temp_password_set,
      migrated_to_supabase_at,
      invitation_accepted_at,
      created_at,
      updated_at
    ) VALUES (
      new_user_id,
      auth_record.id,
      auth_record.email,
      user_full_name,
      assigned_role_id,
      true,
      true,
      now(),
      now(),
      now(),
      now()
    );

    RAISE NOTICE 'App user created successfully';

    -- Mark invitation as accepted
    UPDATE user_invitations
    SET 
      accepted_at = now(),
      accepted_by_auth_id = auth_record.id
    WHERE id = invitation_record.id;

    RAISE NOTICE 'Invitation marked as accepted';

    result := json_build_object(
      'success', true,
      'message', 'Successfully completed user registration',
      'user_id', new_user_id,
      'auth_user_id', auth_record.id
    );
    RETURN result;

  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Error creating app_user: %', SQLERRM;
    
    result := json_build_object(
      'success', false,
      'message', 'Error creating user: ' || SQLERRM,
      'user_id', null,
      'auth_user_id', null
    );
    RETURN result;
  END;
END;
$$;

COMMENT ON FUNCTION complete_user_registration(text) IS
'Manually completes a failed user registration by creating the app_users record for an existing auth user.
Returns JSON with success status, message, user_id, and auth_user_id.';

-- Grant execute permissions to all users (needed for signup flow)
GRANT EXECUTE ON FUNCTION complete_user_registration(text) TO authenticated;
GRANT EXECUTE ON FUNCTION complete_user_registration(text) TO anon;
