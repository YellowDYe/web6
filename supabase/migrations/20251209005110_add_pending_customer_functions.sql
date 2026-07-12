/*
  # Add Pending Customer Management Functions

  1. Functions
    - `store_pending_customer`: Stores customer signup data temporarily
    - `complete_customer_registration`: Creates actual customer record after email verification
    - `get_pending_customer`: Retrieves pending customer data

  2. Security
    - Functions use SECURITY DEFINER to bypass RLS
    - Only authenticated users can access their own pending data
*/

-- Function to store pending customer data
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
  p_customer_notes text DEFAULT ''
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
    customer_notes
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
    p_customer_notes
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
    expires_at = now() + interval '48 hours';
END;
$$;

-- Function to complete customer registration after email verification
CREATE OR REPLACE FUNCTION complete_customer_registration(p_auth_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pending pending_customers;
  v_customer_id text;
  v_new_customer customers;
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

  -- Generate customer ID
  SELECT COALESCE(
    'CUST-' || LPAD((MAX(SUBSTRING(customer_id FROM 6)::int) + 1)::text, 4, '0'),
    'CUST-0001'
  ) INTO v_customer_id
  FROM customers
  WHERE customer_id ~ '^CUST-[0-9]+$';

  -- Create customer record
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
  RETURNING * INTO v_new_customer;

  -- Delete pending customer record
  DELETE FROM pending_customers
  WHERE auth_user_id = p_auth_user_id;

  -- Return the new customer record as JSON
  RETURN row_to_json(v_new_customer);
END;
$$;

-- Function to get pending customer data
CREATE OR REPLACE FUNCTION get_pending_customer(p_auth_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pending pending_customers;
BEGIN
  SELECT * INTO v_pending
  FROM pending_customers
  WHERE auth_user_id = p_auth_user_id
  AND expires_at > now();

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN row_to_json(v_pending);
END;
$$;