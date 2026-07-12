/*
  # Add Secure Customer Account Creation Function
  
  ## Overview
  Creates a secure database function to handle customer account creation during signup,
  bypassing RLS restrictions when no authenticated session exists yet (email verification pending).
  
  ## Changes
  
  1. **New Function: create_customer_account**
     - Creates customer records for newly signed up users
     - Uses SECURITY DEFINER to bypass RLS when no session exists
     - Validates auth user exists before creating customer
     - Generates next customer ID automatically
     - Returns the newly created customer record
  
  2. **Security**
     - Function validates auth_user_id exists in auth.users
     - Function prevents duplicate customer records for same auth user
     - Grants EXECUTE to anon and authenticated roles (needed for pre-verification signup)
  
  ## Why This Is Needed
  When email verification is enabled, users don't have an active session after auth.signUp().
  Without a session, auth.uid() returns NULL, blocking the INSERT by RLS policies.
  This function uses SECURITY DEFINER to insert the record while maintaining security.
*/

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS create_customer_account;

-- Create function to generate next customer ID
CREATE OR REPLACE FUNCTION generate_next_customer_id()
RETURNS text AS $$
DECLARE
  v_max_number integer;
  v_next_number integer;
BEGIN
  -- Get the highest numeric part from existing customer IDs
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(customer_id FROM 'CUST-([0-9]+)') AS integer)
  ), 0) INTO v_max_number
  FROM customers
  WHERE customer_id ~ '^CUST-[0-9]+$';
  
  -- Generate next number
  v_next_number := v_max_number + 1;
  
  -- Return formatted customer ID
  RETURN 'CUST-' || LPAD(v_next_number::text, 4, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to create customer account
CREATE OR REPLACE FUNCTION create_customer_account(
  p_auth_user_id uuid,
  p_customer_email text,
  p_customer_name text,
  p_customer_lastname text,
  p_customer_phone text,
  p_customer_street text,
  p_customer_street_number text,
  p_customer_interior_number text DEFAULT '',
  p_customer_colonia text DEFAULT '',
  p_customer_delegacion text DEFAULT '',
  p_customer_postal_code text DEFAULT '',
  p_customer_delivery_instructions text DEFAULT '',
  p_customer_restrictions jsonb DEFAULT '[]'::jsonb,
  p_customer_notes text DEFAULT '',
  p_country_code text DEFAULT '+52',
  p_billing_name text DEFAULT '',
  p_rfc text DEFAULT '',
  p_billing_postal_code text DEFAULT '',
  p_billing_neighborhood text DEFAULT '',
  p_billing_street text DEFAULT '',
  p_billing_exterior_number text DEFAULT '',
  p_billing_interior_number text DEFAULT '',
  p_billing_state text DEFAULT '',
  p_billing_municipality text DEFAULT '',
  p_tax_regime text DEFAULT ''
)
RETURNS customers AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_customer_id text;
  v_auth_user_exists boolean;
BEGIN
  -- Validate that auth user exists
  SELECT EXISTS(
    SELECT 1 FROM auth.users WHERE id = p_auth_user_id
  ) INTO v_auth_user_exists;
  
  IF NOT v_auth_user_exists THEN
    RAISE EXCEPTION 'Auth user does not exist';
  END IF;
  
  -- Check if customer already exists for this auth user
  SELECT * INTO v_customer
  FROM customers
  WHERE auth_user_id = p_auth_user_id
  LIMIT 1;
  
  IF v_customer.id IS NOT NULL THEN
    RAISE EXCEPTION 'Customer already exists for this auth user';
  END IF;
  
  -- Generate next customer ID
  v_customer_id := generate_next_customer_id();
  
  -- Insert new customer record
  INSERT INTO customers (
    customer_id,
    auth_user_id,
    customer_email,
    customer_name,
    customer_lastname,
    customer_phone,
    customer_street,
    customer_street_number,
    customer_interior_number,
    customer_colonia,
    customer_delegacion,
    customer_postal_code,
    customer_delivery_instructions,
    customer_restrictions,
    customer_notes,
    country_code,
    billing_name,
    rfc,
    billing_postal_code,
    billing_neighborhood,
    billing_street,
    billing_exterior_number,
    billing_interior_number,
    billing_state,
    billing_municipality,
    tax_regime,
    email_verified,
    last_login
  ) VALUES (
    v_customer_id,
    p_auth_user_id,
    p_customer_email,
    p_customer_name,
    p_customer_lastname,
    p_customer_phone,
    p_customer_street,
    p_customer_street_number,
    p_customer_interior_number,
    p_customer_colonia,
    p_customer_delegacion,
    p_customer_postal_code,
    p_customer_delivery_instructions,
    p_customer_restrictions,
    p_customer_notes,
    p_country_code,
    p_billing_name,
    p_rfc,
    p_billing_postal_code,
    p_billing_neighborhood,
    p_billing_street,
    p_billing_exterior_number,
    p_billing_interior_number,
    p_billing_state,
    p_billing_municipality,
    p_tax_regime,
    false,
    now()
  )
  RETURNING * INTO v_customer;
  
  RETURN v_customer;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION generate_next_customer_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb, text, text, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated;
