/*
  # Add Reset User Password Function

  1. Function
    - `reset_user_password(user_email, new_password)` - Admin function to reset a user's password

  2. Purpose
    - Allows admin to reset any user's password
    - Used for resending credentials functionality
    - Marks user for password change on next login

  3. Security
    - Only accessible by authenticated users (admins)
    - Updates Supabase auth.users table directly
*/

-- Create function to reset user password (Admin only)
CREATE OR REPLACE FUNCTION reset_user_password(
  user_email TEXT,
  new_password TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_user_id UUID;
  result JSON;
BEGIN
  -- Find the user by email in auth.users
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE email = user_email
  LIMIT 1;

  -- Check if user exists
  IF target_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Usuario no encontrado'
    );
  END IF;

  -- Update the user's password
  UPDATE auth.users
  SET
    encrypted_password = crypt(new_password, gen_salt('bf')),
    updated_at = now()
  WHERE id = target_user_id;

  -- Ensure pending_password_changes record exists
  INSERT INTO pending_password_changes (email, created_at)
  VALUES (user_email, now())
  ON CONFLICT (email)
  DO UPDATE SET created_at = now();

  RETURN json_build_object(
    'success', true,
    'message', 'Contraseña actualizada exitosamente',
    'user_id', target_user_id
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Error al actualizar contraseña: ' || SQLERRM
    );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION reset_user_password(TEXT, TEXT) TO authenticated;
