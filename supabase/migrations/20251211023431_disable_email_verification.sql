/*
  # Disable Email Verification

  1. Changes
    - Configure auth to not require email confirmation
    - Set email_confirmed_at automatically on signup
    - Update existing unconfirmed users to be confirmed

  2. Security
    - This removes the email verification requirement
    - Users can login immediately after signup
*/

-- Update auth configuration to disable email confirmation
-- Note: This is typically done via Supabase Dashboard under Authentication > Settings
-- However, we can set confirmed_at for new signups via a trigger

-- Create a function to auto-confirm emails on signup
CREATE OR REPLACE FUNCTION public.auto_confirm_email()
RETURNS TRIGGER AS $$
BEGIN
  -- Automatically confirm email for new auth users
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-confirm emails (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'auto_confirm_email_trigger'
  ) THEN
    CREATE TRIGGER auto_confirm_email_trigger
      BEFORE INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION public.auto_confirm_email();
  END IF;
END $$;

-- Update any existing unconfirmed users to be confirmed
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, created_at)
WHERE email_confirmed_at IS NULL;

-- Add comment
COMMENT ON FUNCTION public.auto_confirm_email IS 'Automatically confirms user emails on signup to disable email verification requirement';
