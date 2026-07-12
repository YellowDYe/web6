/*
  # Fix Email Check to Actually Query Auth.Users Table

  ## Problem
  The check_customer_email_exists function only checks if a customer record has auth_user_id filled,
  but doesn't actually verify if an auth.users account exists with that email.

  ## Solution
  Update the function to:
  1. Check customers table for email
  2. Actually query auth.users table to see if auth account exists with that email
  3. Return correct has_auth status based on auth.users query

  ## Changes
  - Replace check_customer_email_exists function to query auth.users
  - Add proper permissions for auth schema access
*/

-- Drop and recreate the function with proper auth.users check
CREATE OR REPLACE FUNCTION check_customer_email_exists(p_email text)
RETURNS TABLE (
  email_exists boolean,
  has_auth boolean,
  customer_data jsonb
) 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_auth_exists boolean;
BEGIN
  -- Check if email exists in auth.users table
  SELECT EXISTS (
    SELECT 1 
    FROM auth.users 
    WHERE email = p_email
  ) INTO v_auth_exists;

  -- Check if email exists in customers table
  SELECT * INTO v_customer
  FROM customers
  WHERE customer_email = p_email
  LIMIT 1;
  
  -- Case 1: Email has auth account (regardless of customer record)
  IF v_auth_exists THEN
    RETURN QUERY SELECT true, true, NULL::jsonb;
    RETURN;
  END IF;
  
  -- Case 2: Customer exists but no auth account - return customer data for pre-fill
  IF v_customer.id IS NOT NULL THEN
    RETURN QUERY SELECT 
      true, 
      false, 
      jsonb_build_object(
        'id', v_customer.id,
        'customer_id', v_customer.customer_id,
        'customer_name', v_customer.customer_name,
        'customer_lastname', v_customer.customer_lastname,
        'customer_phone', v_customer.customer_phone,
        'customer_street', v_customer.customer_street,
        'customer_street_number', v_customer.customer_street_number,
        'customer_interior_number', v_customer.customer_interior_number,
        'customer_colonia', v_customer.customer_colonia,
        'customer_delegacion', v_customer.customer_delegacion,
        'customer_postal_code', v_customer.customer_postal_code,
        'customer_delivery_instructions', v_customer.customer_delivery_instructions,
        'customer_restrictions', v_customer.customer_restrictions,
        'customer_notes', v_customer.customer_notes,
        'country_code', v_customer.country_code,
        'billing_name', v_customer.billing_name,
        'rfc', v_customer.rfc,
        'billing_postal_code', v_customer.billing_postal_code,
        'billing_neighborhood', v_customer.billing_neighborhood,
        'billing_street', v_customer.billing_street,
        'billing_exterior_number', v_customer.billing_exterior_number,
        'billing_interior_number', v_customer.billing_interior_number,
        'billing_state', v_customer.billing_state,
        'billing_municipality', v_customer.billing_municipality,
        'tax_regime', v_customer.tax_regime
      );
    RETURN;
  END IF;

  -- Case 3: Email doesn't exist anywhere
  RETURN QUERY SELECT false, false, NULL::jsonb;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION check_customer_email_exists(text) TO anon, authenticated;
