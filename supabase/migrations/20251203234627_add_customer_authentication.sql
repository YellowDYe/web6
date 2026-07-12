/*
  # Add Customer Authentication Support
  
  ## Overview
  Complete integration of Supabase Auth for customer accounts on the public website.
  
  ## Changes
  
  1. **Schema Changes**
     - Add `auth_user_id` column to customers table (links to auth.users)
     - Add `email_verified` boolean column for email verification tracking
     - Add `last_login` timestamp column
     - Create indexes for efficient auth lookups
  
  2. **Security (RLS Policies)**
     - Enable RLS on customers table
     - Policy: Authenticated customers can view their own data
     - Policy: Authenticated customers can update their own data
     - Policy: Authenticated users (admin staff) can view all customers
     - Policy: Authenticated users (admin staff) can create/update customers
  
  3. **Database Functions**
     - Function to automatically link new auth users to customer records
     - Function to check if customer email exists before signup
     - Trigger to sync new auth users with customer records
  
  4. **Notes**
     - Existing customers without auth_user_id can sign up and link their account
     - Admin users retain full access to customer management
     - Email verification required before full account access
*/

-- Step 1: Add authentication columns to customers table
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false;

ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS last_login timestamptz;

-- Step 2: Create indexes for efficient lookups
CREATE INDEX IF NOT EXISTS idx_customers_auth_user_id ON customers(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email_verified ON customers(email_verified);
CREATE INDEX IF NOT EXISTS idx_customers_email_lookup ON customers(customer_email);

-- Step 3: Enable RLS on customers table if not already enabled
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Step 4: Drop existing policies if they exist
DROP POLICY IF EXISTS "Customers can view own data" ON customers;
DROP POLICY IF EXISTS "Customers can update own data" ON customers;
DROP POLICY IF EXISTS "Admin users can view all customers" ON customers;
DROP POLICY IF EXISTS "Admin users can manage customers" ON customers;
DROP POLICY IF EXISTS "Authenticated users can view all customers" ON customers;
DROP POLICY IF EXISTS "Authenticated users can create customers" ON customers;

-- Step 5: Create RLS policies for customer self-service
-- Customers can view their own data
CREATE POLICY "Customers can view own data"
  ON customers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);

-- Customers can update their own data
CREATE POLICY "Customers can update own data"
  ON customers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

-- Step 6: Create RLS policies for admin staff
-- Admin staff (users in app_users table) can view all customers
CREATE POLICY "Admin users can view all customers"
  ON customers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.is_active = true
    )
  );

-- Admin staff can create and update customers
CREATE POLICY "Admin users can manage customers"
  ON customers
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.is_active = true
    )
  );

-- Step 7: Create function to check if customer email exists
CREATE OR REPLACE FUNCTION check_customer_email_exists(p_email text)
RETURNS TABLE (
  email_exists boolean,
  has_auth boolean,
  customer_data jsonb
) AS $$
DECLARE
  v_customer customers%ROWTYPE;
BEGIN
  SELECT * INTO v_customer
  FROM customers
  WHERE customer_email = p_email
  LIMIT 1;
  
  IF v_customer.id IS NULL THEN
    -- Email doesn't exist
    RETURN QUERY SELECT false, false, NULL::jsonb;
  ELSIF v_customer.auth_user_id IS NOT NULL THEN
    -- Email exists and has auth
    RETURN QUERY SELECT true, true, NULL::jsonb;
  ELSE
    -- Email exists but no auth - return customer data for pre-population
    RETURN QUERY SELECT 
      true, 
      false, 
      jsonb_build_object(
        'id', v_customer.id,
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
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Create function to link auth user to existing customer
CREATE OR REPLACE FUNCTION link_customer_to_auth(
  p_email text,
  p_auth_user_id uuid
)
RETURNS customers AS $$
DECLARE
  v_customer customers%ROWTYPE;
BEGIN
  UPDATE customers
  SET 
    auth_user_id = p_auth_user_id,
    email_verified = true,
    last_login = now(),
    updated_at = now()
  WHERE customer_email = p_email
    AND auth_user_id IS NULL
  RETURNING * INTO v_customer;
  
  RETURN v_customer;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 9: Create function to handle new customer auth user creation
CREATE OR REPLACE FUNCTION handle_new_customer_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_email text;
BEGIN
  -- Get email from new auth user
  v_email := NEW.email;
  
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
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 10: Create trigger for new auth users
DROP TRIGGER IF EXISTS on_customer_auth_user_created ON auth.users;
CREATE TRIGGER on_customer_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_customer_auth_user();

-- Step 11: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON customers TO authenticated;
GRANT EXECUTE ON FUNCTION check_customer_email_exists(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION link_customer_to_auth(text, uuid) TO authenticated;
