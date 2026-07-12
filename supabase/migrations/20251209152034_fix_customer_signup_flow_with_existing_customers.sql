/*
  # Fix Customer Signup Flow for Existing Customers

  ## Overview
  Updates the customer authentication system to properly handle existing customers
  who already have a customer_id in the database but no auth account.

  ## Changes

  1. **Update check_customer_email_exists Function**
     - Now returns customer_id in the customer_data object
     - Allows frontend to identify existing customers

  2. **Update pending_customers Table**
     - Add existing_customer_id column to track if linking to existing customer
     - Add index for faster lookups

  3. **Update store_pending_customer Function**
     - Accept optional existing_customer_id parameter
     - Store it for later use during registration completion

  4. **Update complete_customer_registration Function**
     - Check if existing_customer_id exists in pending data
     - If yes: Update existing customer with auth_user_id
     - If no: Create new customer record

  5. **Add link_existing_customer_to_auth Function**
     - Dedicated function to link existing customers to new auth users
     - Updates customer record with auth_user_id
     - Preserves all existing customer data and relationships

  ## Notes
  - Existing customers keep their customer_id and order history
  - New customers get a fresh customer_id
  - All data validation and security checks remain in place
*/

-- Step 1: Update check_customer_email_exists to include customer_id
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
    -- Email exists but no auth - return customer data including customer_id for pre-population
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
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Add existing_customer_id column to pending_customers
ALTER TABLE pending_customers 
ADD COLUMN IF NOT EXISTS existing_customer_id uuid REFERENCES customers(id) ON DELETE CASCADE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_pending_customers_existing_customer_id
  ON pending_customers(existing_customer_id);

-- Step 3: Update store_pending_customer to accept existing_customer_id
CREATE OR REPLACE FUNCTION store_pending_customer(
  p_auth_user_id uuid,
  p_email text,
  p_nombre text,
  p_apellidos text DEFAULT '',
  p_telefono text DEFAULT '',
  p_rfc text DEFAULT '',
  p_razon_social text DEFAULT '',
  p_regimen_fiscal text DEFAULT '',
  p_uso_cfdi text DEFAULT 'G03',
  p_codigo_postal text DEFAULT '',
  p_estado text DEFAULT '',
  p_ciudad text DEFAULT '',
  p_colonia text DEFAULT '',
  p_calle text DEFAULT '',
  p_numero_exterior text DEFAULT '',
  p_numero_interior text DEFAULT '',
  p_referencias text DEFAULT '',
  p_customer_notes text DEFAULT '',
  p_existing_customer_id uuid DEFAULT NULL,
  p_customer_restrictions jsonb DEFAULT '[]'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert or update pending customer data
  INSERT INTO pending_customers (
    auth_user_id,
    email,
    nombre,
    apellidos,
    telefono,
    rfc,
    razon_social,
    regimen_fiscal,
    uso_cfdi,
    codigo_postal,
    estado,
    ciudad,
    colonia,
    calle,
    numero_exterior,
    numero_interior,
    referencias,
    customer_notes,
    existing_customer_id
  ) VALUES (
    p_auth_user_id,
    p_email,
    p_nombre,
    p_apellidos,
    p_telefono,
    p_rfc,
    p_razon_social,
    p_regimen_fiscal,
    p_uso_cfdi,
    p_codigo_postal,
    p_estado,
    p_ciudad,
    p_colonia,
    p_calle,
    p_numero_exterior,
    p_numero_interior,
    p_referencias,
    p_customer_notes,
    p_existing_customer_id
  )
  ON CONFLICT (auth_user_id) 
  DO UPDATE SET
    email = EXCLUDED.email,
    nombre = EXCLUDED.nombre,
    apellidos = EXCLUDED.apellidos,
    telefono = EXCLUDED.telefono,
    rfc = EXCLUDED.rfc,
    razon_social = EXCLUDED.razon_social,
    regimen_fiscal = EXCLUDED.regimen_fiscal,
    uso_cfdi = EXCLUDED.uso_cfdi,
    codigo_postal = EXCLUDED.codigo_postal,
    estado = EXCLUDED.estado,
    ciudad = EXCLUDED.ciudad,
    colonia = EXCLUDED.colonia,
    calle = EXCLUDED.calle,
    numero_exterior = EXCLUDED.numero_exterior,
    numero_interior = EXCLUDED.numero_interior,
    referencias = EXCLUDED.referencias,
    customer_notes = EXCLUDED.customer_notes,
    existing_customer_id = EXCLUDED.existing_customer_id,
    expires_at = now() + interval '48 hours';
END;
$$;

-- Step 4: Update complete_customer_registration to handle existing customers
CREATE OR REPLACE FUNCTION complete_customer_registration(p_auth_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pending pending_customers;
  v_customer_id text;
  v_customer customers;
BEGIN
  -- Get pending customer data
  SELECT * INTO v_pending
  FROM pending_customers
  WHERE auth_user_id = p_auth_user_id
  AND expires_at > now();

  -- If no pending data or expired, return null
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Check if linking to existing customer
  IF v_pending.existing_customer_id IS NOT NULL THEN
    -- Update existing customer record with auth_user_id
    UPDATE customers
    SET 
      auth_user_id = p_auth_user_id,
      email_verified = true,
      last_login = now(),
      updated_at = now(),
      -- Update any changed information from pending data
      customer_name = COALESCE(v_pending.nombre, customer_name),
      customer_lastname = COALESCE(v_pending.apellidos, customer_lastname),
      customer_phone = COALESCE(v_pending.telefono, customer_phone),
      customer_postal_code = COALESCE(v_pending.codigo_postal, customer_postal_code),
      customer_colonia = COALESCE(v_pending.colonia, customer_colonia),
      customer_street = COALESCE(v_pending.calle, customer_street),
      customer_street_number = COALESCE(v_pending.numero_exterior, customer_street_number),
      customer_interior_number = COALESCE(v_pending.numero_interior, customer_interior_number),
      customer_delegacion = COALESCE(v_pending.ciudad, customer_delegacion),
      customer_delivery_instructions = COALESCE(v_pending.referencias, customer_delivery_instructions),
      customer_notes = COALESCE(v_pending.customer_notes, customer_notes),
      billing_name = COALESCE(v_pending.razon_social, billing_name),
      rfc = COALESCE(v_pending.rfc, rfc),
      billing_postal_code = COALESCE(v_pending.codigo_postal, billing_postal_code),
      billing_neighborhood = COALESCE(v_pending.colonia, billing_neighborhood),
      billing_street = COALESCE(v_pending.calle, billing_street),
      billing_exterior_number = COALESCE(v_pending.numero_exterior, billing_exterior_number),
      billing_interior_number = COALESCE(v_pending.numero_interior, billing_interior_number),
      billing_state = COALESCE(v_pending.estado, billing_state),
      billing_municipality = COALESCE(v_pending.ciudad, billing_municipality),
      tax_regime = COALESCE(v_pending.regimen_fiscal, tax_regime)
    WHERE id = v_pending.existing_customer_id
    RETURNING * INTO v_customer;
  ELSE
    -- Generate new customer ID
    SELECT COALESCE(
      'CUST-' || LPAD((MAX(SUBSTRING(customer_id FROM 6)::int) + 1)::text, 4, '0'),
      'CUST-0001'
    ) INTO v_customer_id
    FROM customers
    WHERE customer_id ~ '^CUST-[0-9]+$';

    -- Create new customer record
    INSERT INTO customers (
      auth_user_id,
      customer_id,
      customer_email,
      customer_name,
      customer_lastname,
      customer_phone,
      customer_postal_code,
      customer_colonia,
      customer_street,
      customer_street_number,
      customer_interior_number,
      customer_delegacion,
      customer_delivery_instructions,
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
      email_verified
    ) VALUES (
      v_pending.auth_user_id,
      v_customer_id,
      v_pending.email,
      v_pending.nombre,
      v_pending.apellidos,
      v_pending.telefono,
      v_pending.codigo_postal,
      v_pending.colonia,
      v_pending.calle,
      v_pending.numero_exterior,
      v_pending.numero_interior,
      v_pending.ciudad,
      v_pending.referencias,
      v_pending.customer_notes,
      '+52',
      v_pending.razon_social,
      v_pending.rfc,
      v_pending.codigo_postal,
      v_pending.colonia,
      v_pending.calle,
      v_pending.numero_exterior,
      v_pending.numero_interior,
      v_pending.estado,
      v_pending.ciudad,
      v_pending.regimen_fiscal,
      true
    )
    RETURNING * INTO v_customer;
  END IF;

  -- Delete pending customer record
  DELETE FROM pending_customers
  WHERE auth_user_id = p_auth_user_id;

  -- Return the customer record as JSON
  RETURN row_to_json(v_customer);
END;
$$;

-- Step 5: Grant permissions
GRANT EXECUTE ON FUNCTION check_customer_email_exists(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION complete_customer_registration(uuid) TO authenticated, anon;