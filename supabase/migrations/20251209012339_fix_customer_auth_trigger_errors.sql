/*
  # Fix Customer Auth Trigger Errors
  
  ## Problem
  The handle_new_customer_auth_user trigger may be causing "Database error saving new user"
  because it's running for ALL auth user creations, including admin users.
  
  ## Solution
  - Make the trigger check user_type metadata before attempting to link customers
  - Add error handling to prevent trigger failures from blocking auth user creation
  - Ensure trigger only processes customer signups
  
  ## Changes
  1. Update handle_new_customer_auth_user to check user_type
  2. Add comprehensive error handling
  3. Ensure trigger never throws exceptions that block auth user creation
*/

-- =====================================================
-- Update Customer Auth Trigger to Be More Robust
-- =====================================================

CREATE OR REPLACE FUNCTION handle_new_customer_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_email text;
  v_user_type text;
BEGIN
  -- Get email from new auth user
  v_email := NEW.email;
  
  -- Check user type from metadata
  v_user_type := COALESCE(NEW.raw_user_meta_data->>'user_type', 'admin');
  
  -- Only process if this is a customer signup
  IF v_user_type != 'customer' THEN
    -- This is an admin/staff user, skip customer linking
    RETURN NEW;
  END IF;
  
  -- Log customer signup detected
  RAISE NOTICE 'Customer auth trigger: Processing customer signup for %', v_email;
  
  BEGIN
    -- Check if there's an existing customer with this email but no auth_user_id
    SELECT * INTO v_customer
    FROM customers
    WHERE customer_email = v_email
      AND auth_user_id IS NULL
    LIMIT 1;
    
    IF v_customer.id IS NOT NULL THEN
      -- Link existing customer to this auth user
      UPDATE customers
      SET 
        auth_user_id = NEW.id,
        email_verified = NEW.email_confirmed_at IS NOT NULL,
        last_login = now(),
        updated_at = now()
      WHERE id = v_customer.id;
      
      RAISE NOTICE 'Customer auth trigger: Linked existing customer % to auth user', v_customer.id;
    ELSE
      RAISE NOTICE 'Customer auth trigger: No existing customer to link for %', v_email;
    END IF;
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Log error but don't fail the trigger
      RAISE WARNING 'Customer auth trigger: Error linking customer: %', SQLERRM;
      -- Continue anyway - the application will create the customer record later
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION handle_new_customer_auth_user() IS
'Trigger function that links existing customers to new auth users.
Only processes customer signups (user_type=customer).
Never throws exceptions that would block auth user creation.';

-- =====================================================
-- Verify Trigger Exists
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'on_customer_auth_user_created'
    AND event_object_table = 'users'
    AND event_object_schema = 'auth'
  ) THEN
    -- Recreate trigger if it doesn't exist
    CREATE TRIGGER on_customer_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION handle_new_customer_auth_user();
    
    RAISE NOTICE 'Created missing customer auth trigger';
  ELSE
    RAISE NOTICE 'Customer auth trigger already exists';
  END IF;
END $$;

-- =====================================================
-- Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Customer Auth Trigger Fixed';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Trigger now checks user_type metadata';
  RAISE NOTICE '  ✓ Only processes customer signups';
  RAISE NOTICE '  ✓ Comprehensive error handling prevents blocking';
  RAISE NOTICE '  ✓ Never throws exceptions that stop auth user creation';
  RAISE NOTICE '=======================================================';
END $$;
