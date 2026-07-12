/*
  # Complete Invitation System Rebuild - Fresh Start

  ## Overview
  This migration provides a clean, working foundation for the user invitation system.
  All previous problematic invitation migrations have been removed.

  ## Role System
  Establishes four core roles:
  - ADMIN: Full system access (superuser)
  - AGENTE: Sales agent with operational permissions
  - DELIVERY: Delivery driver with limited access
  - customer: Default role for self-registered users

  ## Invitation Flow
  1. Admin creates invitation → record in user_invitations table only
  2. User receives email with invitation link
  3. User clicks link → validates token
  4. User registers (Google or email/password) → creates Supabase Auth user
  5. Trigger automatically creates app_users record with invited role
  6. Invitation marked as accepted
  7. User redirected to dashboard

  ## Changes
  1. Ensure all four roles exist with correct permissions
  2. Create/recreate handle_new_auth_user trigger with clean logic
  3. Create validate_invitation_token database function
  4. Add proper indexes for performance
  5. Add superseded_at support for resending invitations
*/

-- =====================================================
-- STEP 1: Ensure All Required Roles Exist
-- =====================================================

-- Create customer role if it doesn't exist
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active)
VALUES ('customer', 'Cliente', 'Usuario cliente con acceso básico al sistema', true, true)
ON CONFLICT (role_id) DO NOTHING;

-- Verify ADMIN, AGENTE, DELIVERY roles exist (should be there from earlier migrations)
INSERT INTO user_roles (role_id, role_name, role_description, is_system_role, is_active) VALUES
  ('ADMIN', 'Administrador', 'Acceso completo al sistema con todos los permisos administrativos', true, true),
  ('AGENTE', 'Agente de Ventas', 'Gestión de pedidos, clientes y operaciones comerciales', true, true),
  ('DELIVERY', 'Repartidor', 'Acceso a funciones de entrega y logística', true, true)
ON CONFLICT (role_id) DO NOTHING;

-- =====================================================
-- STEP 2: Ensure Customer Role Has Basic Permissions
-- =====================================================

INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('customer', 'dashboard_view'),
  ('customer', 'orders_view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- =====================================================
-- STEP 3: Add Superseded Support to Invitations
-- =====================================================

-- Add columns for invitation superseding (allows resending invitations)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'superseded_at'
  ) THEN
    ALTER TABLE user_invitations ADD COLUMN superseded_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'superseded_by'
  ) THEN
    ALTER TABLE user_invitations ADD COLUMN superseded_by uuid REFERENCES user_invitations(id) ON DELETE SET NULL;
  END IF;
END $$;

COMMENT ON COLUMN user_invitations.superseded_at IS
'Timestamp when this invitation was replaced by a newer one. NULL means invitation is still active.';

COMMENT ON COLUMN user_invitations.superseded_by IS
'Reference to the invitation that replaced this one. NULL if not superseded.';

-- =====================================================
-- STEP 4: Create Clean Trigger Function
-- =====================================================

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_auth_user() CASCADE;

-- Create new, clean trigger function
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  new_user_id text;
  existing_user record;
  pending_invitation record;
  is_oauth_user boolean;
  assigned_role_id text;
  user_full_name text;
BEGIN
  -- Log entry for debugging
  RAISE NOTICE 'Auth trigger fired for email: %, auth_id: %', NEW.email, NEW.id;

  -- Detect if this is an OAuth user (Google, etc.)
  is_oauth_user := NEW.raw_app_meta_data->>'provider' IS NOT NULL
    AND NEW.raw_app_meta_data->>'provider' != 'email';

  -- Extract full name from metadata
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    NEW.email
  );

  -- Check if user already exists with this auth_user_id (prevent duplicates)
  SELECT * INTO existing_user
  FROM app_users
  WHERE auth_user_id = NEW.id
  LIMIT 1;

  IF existing_user.id IS NOT NULL THEN
    RAISE NOTICE 'User already linked to auth user %', NEW.id;
    RETURN NEW;
  END IF;

  -- Try to find existing user by email (not yet linked to auth)
  SELECT * INTO existing_user
  FROM app_users
  WHERE email = NEW.email AND auth_user_id IS NULL
  LIMIT 1;

  IF existing_user.id IS NOT NULL THEN
    -- Link existing app_users record to new auth user
    UPDATE app_users
    SET
      auth_user_id = NEW.id,
      migrated_to_supabase_at = now(),
      temp_password_set = CASE WHEN is_oauth_user THEN true ELSE false END,
      updated_at = now()
    WHERE id = existing_user.id;

    RAISE NOTICE 'Linked existing app_user % to auth user %', existing_user.email, NEW.id;

    -- Check if this was from an invitation and mark it accepted
    UPDATE user_invitations
    SET accepted_at = now()
    WHERE email = NEW.email
      AND accepted_at IS NULL
      AND superseded_at IS NULL
      AND expires_at > now();

    RETURN NEW;
  END IF;

  -- No existing app_users record, create new one
  -- First, check for pending invitation
  SELECT * INTO pending_invitation
  FROM user_invitations
  WHERE email = NEW.email
    AND accepted_at IS NULL
    AND superseded_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  IF pending_invitation.id IS NOT NULL THEN
    -- User has a pending invitation, use the invited role
    assigned_role_id := pending_invitation.role_id;
    RAISE NOTICE 'Found pending invitation for %, assigning role: %', NEW.email, assigned_role_id;
  ELSE
    -- No invitation, assign default customer role
    assigned_role_id := 'customer';
    RAISE NOTICE 'No invitation found for %, assigning default customer role', NEW.email;
  END IF;

  -- Validate that the role exists
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE role_id = assigned_role_id AND is_active = true) THEN
    RAISE WARNING 'Role % does not exist or is not active, using customer role', assigned_role_id;
    assigned_role_id := 'customer';
  END IF;

  -- Generate new user ID
  SELECT COALESCE(
    'USR' || (MAX(CAST(SUBSTRING(user_id FROM 4) AS INTEGER)) + 1)::text,
    'USR1'
  ) INTO new_user_id
  FROM app_users
  WHERE user_id ~ '^USR[0-9]+$';

  RAISE NOTICE 'Generated new user_id: %', new_user_id;

  -- Create new app user
  BEGIN
    INSERT INTO app_users (
      user_id, auth_user_id, email, full_name, role_id,
      is_active, temp_password_set, migrated_to_supabase_at,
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
      CASE WHEN pending_invitation.id IS NOT NULL THEN now() ELSE NULL END
    );

    RAISE NOTICE 'Created new app_user % with auth user % and role %', NEW.email, NEW.id, assigned_role_id;

    -- If user accepted an invitation, mark it as accepted
    IF pending_invitation.id IS NOT NULL THEN
      UPDATE user_invitations
      SET accepted_at = now()
      WHERE id = pending_invitation.id;
      RAISE NOTICE 'Marked invitation as accepted';
    END IF;

    RETURN NEW;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE NOTICE 'User % already exists (unique violation), skipping creation', NEW.email;
      RETURN NEW;
    WHEN foreign_key_violation THEN
      RAISE WARNING 'Foreign key violation creating user: %, role_id: %', SQLERRM, assigned_role_id;
      -- Try again with customer role if the assigned role caused FK violation
      IF assigned_role_id != 'customer' THEN
        BEGIN
          INSERT INTO app_users (
            user_id, auth_user_id, email, full_name, role_id,
            is_active, temp_password_set, migrated_to_supabase_at
          ) VALUES (
            new_user_id, NEW.id, NEW.email,
            user_full_name,
            'customer', true,
            CASE WHEN is_oauth_user THEN true ELSE false END,
            now()
          );
          RAISE NOTICE 'Created user % with fallback customer role', NEW.email;
        EXCEPTION
          WHEN OTHERS THEN
            RAISE WARNING 'Error creating user with fallback role: % %', SQLERRM, SQLSTATE;
        END;
      END IF;
      RETURN NEW;
    WHEN OTHERS THEN
      RAISE WARNING 'Error creating app_user: % %', SQLERRM, SQLSTATE;
      RETURN NEW;
  END;
END;
$function$;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

COMMENT ON FUNCTION handle_new_auth_user() IS
'Trigger function that runs when a new Supabase auth user is created.
Checks for pending invitations and creates app_users record with appropriate role.
Links existing app_users records if they exist without auth_user_id.
Falls back to customer role if invited role does not exist.';

-- =====================================================
-- STEP 5: Create Invitation Validation Function
-- =====================================================

CREATE OR REPLACE FUNCTION validate_invitation_token(token text)
RETURNS TABLE (
  valid boolean,
  invitation_id text,
  email text,
  role_id text,
  role_name text,
  invited_by_name text,
  expires_at timestamptz,
  error_message text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  invitation_record record;
BEGIN
  -- Try to find the invitation
  SELECT
    ui.id,
    ui.invitation_id,
    ui.email,
    ui.role_id,
    ui.accepted_at,
    ui.expires_at,
    ui.superseded_at,
    ur.role_name,
    au.full_name as invited_by_name
  INTO invitation_record
  FROM user_invitations ui
  LEFT JOIN user_roles ur ON ui.role_id = ur.role_id
  LEFT JOIN app_users au ON ui.invited_by = au.user_id
  WHERE ui.invitation_token = token
  LIMIT 1;

  -- Check if invitation exists
  IF invitation_record.id IS NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'Invitación no encontrada'::text;
    RETURN;
  END IF;

  -- Check if superseded
  IF invitation_record.superseded_at IS NOT NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'Esta invitación ha sido reemplazada por una nueva. Por favor revisa tu correo para la invitación más reciente.'::text;
    RETURN;
  END IF;

  -- Check if already accepted
  IF invitation_record.accepted_at IS NOT NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'Esta invitación ya ha sido utilizada'::text;
    RETURN;
  END IF;

  -- Check if expired
  IF invitation_record.expires_at < now() THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'La invitación ha expirado'::text;
    RETURN;
  END IF;

  -- Valid invitation
  RETURN QUERY SELECT
    true,
    invitation_record.invitation_id,
    invitation_record.email,
    invitation_record.role_id,
    invitation_record.role_name,
    invitation_record.invited_by_name,
    invitation_record.expires_at,
    NULL::text;
END;
$function$;

COMMENT ON FUNCTION validate_invitation_token(text) IS
'Validates an invitation token and returns invitation details if valid, or error message if invalid/expired/used/superseded.';

-- =====================================================
-- STEP 6: Create Function to Get Pending Invitation
-- =====================================================

CREATE OR REPLACE FUNCTION get_pending_invitation_by_email(user_email text)
RETURNS TABLE (
  id uuid,
  invitation_id text,
  email text,
  role_id text,
  role_name text,
  invited_by text,
  invited_by_name text,
  invitation_token text,
  expires_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    ui.id,
    ui.invitation_id,
    ui.email,
    ui.role_id,
    ur.role_name,
    ui.invited_by,
    au.full_name as invited_by_name,
    ui.invitation_token,
    ui.expires_at,
    ui.created_at
  FROM user_invitations ui
  LEFT JOIN user_roles ur ON ui.role_id = ur.role_id
  LEFT JOIN app_users au ON ui.invited_by = au.user_id
  WHERE ui.email = user_email
    AND ui.accepted_at IS NULL
    AND ui.superseded_at IS NULL
    AND ui.expires_at > now()
  ORDER BY ui.created_at DESC
  LIMIT 1;
END;
$function$;

COMMENT ON FUNCTION get_pending_invitation_by_email(text) IS
'Retrieves the most recent valid pending invitation for a given email address with role and inviter details.';

-- =====================================================
-- STEP 7: Create Function to Supersede Old Invitations
-- =====================================================

CREATE OR REPLACE FUNCTION supersede_old_invitations(
  user_email text,
  new_invitation_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Mark all pending invitations for this email as superseded
  UPDATE user_invitations
  SET
    superseded_at = now(),
    superseded_by = new_invitation_id
  WHERE email = user_email
    AND id != new_invitation_id
    AND accepted_at IS NULL
    AND superseded_at IS NULL;
END;
$function$;

COMMENT ON FUNCTION supersede_old_invitations(text, uuid) IS
'Marks all pending invitations for a given email as superseded by a new invitation.
Called after creating a new invitation to invalidate older pending ones.';

-- =====================================================
-- STEP 8: Add Indexes for Performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_app_users_auth_user_id ON app_users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_user_invitations_email ON user_invitations(email);
CREATE INDEX IF NOT EXISTS idx_user_invitations_token ON user_invitations(invitation_token);
CREATE INDEX IF NOT EXISTS idx_user_invitations_expires_at ON user_invitations(expires_at);
CREATE INDEX IF NOT EXISTS idx_user_invitations_accepted_at ON user_invitations(accepted_at);
CREATE INDEX IF NOT EXISTS idx_user_invitations_superseded_at ON user_invitations(superseded_at) WHERE superseded_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_invitations_active_by_email ON user_invitations(email) WHERE accepted_at IS NULL AND superseded_at IS NULL;

-- =====================================================
-- STEP 9: Create View for Active Invitations
-- =====================================================

CREATE OR REPLACE VIEW active_user_invitations AS
SELECT
  ui.*,
  ur.role_name,
  au.full_name as invited_by_name
FROM user_invitations ui
LEFT JOIN user_roles ur ON ui.role_id = ur.role_id
LEFT JOIN app_users au ON ui.invited_by = au.user_id
WHERE ui.accepted_at IS NULL
  AND ui.superseded_at IS NULL
  AND ui.expires_at > now();

COMMENT ON VIEW active_user_invitations IS
'View showing only active (non-accepted, non-superseded, non-expired) invitations with role and inviter details.';

-- Enable security invoker for the view
ALTER VIEW active_user_invitations SET (security_invoker = on);

-- =====================================================
-- STEP 10: Add Helpful Comments
-- =====================================================

COMMENT ON TABLE user_invitations IS
'Stores user invitation records. When an admin invites a user, only this record is created.
When the invited user registers via password or Google, the trigger automatically creates
their app_users record with the invited role and marks this invitation as accepted.';

-- =====================================================
-- Final Summary
-- =====================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Invitation system rebuild completed successfully!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Available roles:';
  RAISE NOTICE '  - ADMIN (superuser)';
  RAISE NOTICE '  - AGENTE (sales agent)';
  RAISE NOTICE '  - DELIVERY (delivery driver)';
  RAISE NOTICE '  - customer (default for self-registered users)';
  RAISE NOTICE '';
  RAISE NOTICE 'Invitation flow:';
  RAISE NOTICE '  1. Admin creates invitation';
  RAISE NOTICE '  2. Email sent to user';
  RAISE NOTICE '  3. User registers (Google or email/password)';
  RAISE NOTICE '  4. Trigger creates app_users with invited role';
  RAISE NOTICE '  5. Invitation marked as accepted';
  RAISE NOTICE '=======================================================';
END $$;
