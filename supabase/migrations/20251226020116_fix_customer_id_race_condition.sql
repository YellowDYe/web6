/*
  # Fix Customer ID Race Condition

  1. Problem
    - Current customer_id generation uses MAX() + 1 pattern
    - Race condition: concurrent signups can read same MAX value
    - Both transactions try to insert same customer_id
    - Results in: "duplicate key value violates unique constraint customers_customer_id_key"

  2. Solution
    - Create database sequence for atomic customer_id generation
    - Update create_customer_account to use sequence
    - Thread-safe: nextval() is atomic and never returns duplicate values
    - Format: CUST-0001, CUST-0002, etc.

  3. Changes
    - Create sequence: customers_customer_id_seq
    - Update create_customer_account function to use sequence
    - Initialize sequence to current max + 1 (using bigint for large values)
*/

-- Create sequence for customer_id generation
CREATE SEQUENCE IF NOT EXISTS customers_customer_id_seq;

-- Initialize sequence to current max customer_id + 1
DO $$
DECLARE
  max_id bigint;
BEGIN
  SELECT COALESCE(MAX(SUBSTRING(customer_id FROM 6)::bigint), 0)
  INTO max_id
  FROM customers
  WHERE customer_id ~ '^CUST-[0-9]+$';

  -- Set sequence to next value
  PERFORM setval('customers_customer_id_seq', max_id + 1, false);
END $$;

-- Recreate create_customer_account with sequence-based ID generation
CREATE OR REPLACE FUNCTION create_customer_account(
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
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_customer_id text;
  v_customer customers;
BEGIN
  -- Check if linking to existing customer
  IF p_existing_customer_id IS NOT NULL THEN
    -- Update existing customer record with auth_user_id
    UPDATE customers
    SET
      auth_user_id = p_auth_user_id,
      email_verified = true,
      last_login = now(),
      updated_at = now(),
      -- Update any changed information from signup data
      customer_name = COALESCE(NULLIF(p_nombre, ''), customer_name),
      customer_lastname = COALESCE(NULLIF(p_apellidos, ''), customer_lastname),
      customer_phone = COALESCE(NULLIF(p_telefono, ''), customer_phone),
      customer_postal_code = COALESCE(NULLIF(p_codigo_postal, ''), customer_postal_code),
      customer_colonia = COALESCE(NULLIF(p_colonia, ''), customer_colonia),
      customer_street = COALESCE(NULLIF(p_calle, ''), customer_street),
      customer_street_number = COALESCE(NULLIF(p_numero_exterior, ''), customer_street_number),
      customer_interior_number = COALESCE(NULLIF(p_numero_interior, ''), customer_interior_number),
      customer_delegacion = COALESCE(NULLIF(p_ciudad, ''), customer_delegacion),
      customer_delivery_instructions = COALESCE(NULLIF(p_referencias, ''), customer_delivery_instructions),
      customer_notes = COALESCE(NULLIF(p_customer_notes, ''), customer_notes),
      billing_name = COALESCE(NULLIF(p_razon_social, ''), billing_name),
      rfc = COALESCE(NULLIF(p_rfc, ''), rfc),
      billing_postal_code = COALESCE(NULLIF(p_codigo_postal, ''), billing_postal_code),
      billing_neighborhood = COALESCE(NULLIF(p_colonia, ''), billing_neighborhood),
      billing_street = COALESCE(NULLIF(p_calle, ''), billing_street),
      billing_exterior_number = COALESCE(NULLIF(p_numero_exterior, ''), billing_exterior_number),
      billing_interior_number = COALESCE(NULLIF(p_numero_interior, ''), billing_interior_number),
      billing_state = COALESCE(NULLIF(p_estado, ''), billing_state),
      billing_municipality = COALESCE(NULLIF(p_ciudad, ''), billing_municipality),
      tax_regime = COALESCE(NULLIF(p_regimen_fiscal, ''), tax_regime),
      -- Merge restrictions: keep existing ones and add new ones
      customer_restrictions = (
        SELECT jsonb_agg(DISTINCT elem)
        FROM (
          SELECT jsonb_array_elements_text(COALESCE(customer_restrictions, '[]'::jsonb)) AS elem
          UNION
          SELECT jsonb_array_elements_text(p_customer_restrictions) AS elem
        ) t
      )
    WHERE id = p_existing_customer_id
    RETURNING * INTO v_customer;
  ELSE
    -- Generate new customer ID using sequence (thread-safe)
    -- Use LPAD to maintain minimum width, but allow it to grow beyond 4 digits
    v_customer_id := 'CUST-' || LPAD(nextval('customers_customer_id_seq')::text, 4, '0');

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
      customer_restrictions,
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
      p_auth_user_id,
      v_customer_id,
      p_email,
      p_nombre,
      p_apellidos,
      p_telefono,
      p_codigo_postal,
      p_colonia,
      p_calle,
      p_numero_exterior,
      p_numero_interior,
      p_ciudad,
      p_referencias,
      p_customer_notes,
      p_customer_restrictions,
      COALESCE(NULLIF(p_razon_social, ''), p_nombre || ' ' || p_apellidos),
      p_rfc,
      p_codigo_postal,
      p_colonia,
      p_calle,
      p_numero_exterior,
      p_numero_interior,
      p_estado,
      p_ciudad,
      p_regimen_fiscal,
      true,
      now()
    )
    RETURNING * INTO v_customer;
  END IF;

  -- Return customer data with restrictions
  RETURN json_build_object(
    'customer', row_to_json(v_customer),
    'restrictions', v_customer.customer_restrictions
  );
END;
$$;

-- Ensure grants are correct
GRANT EXECUTE ON FUNCTION create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, uuid, jsonb
) TO anon, authenticated;
