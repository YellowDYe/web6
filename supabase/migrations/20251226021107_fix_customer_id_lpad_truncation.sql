/*
  # Fix Customer ID LPAD Truncation Issue

  1. Problem
    - LPAD(bigint::text, 4, '0') truncates large numbers to 4 characters
    - Sequence value: 1761965219581 becomes 'CUST-1761' (truncated)
    - This 'CUST-1761' already exists, causing duplicate key error
    - LPAD keeps leftmost characters when string > target length

  2. Solution
    - Remove LPAD to allow full number representation
    - For new deployments, customer IDs will be: CUST-1, CUST-2, etc.
    - For existing deployments with large IDs: CUST-1761965219582, etc.
    - No truncation = no collisions

  3. Changes
    - Update create_customer_account to use plain sequence number
    - Simplifies code and prevents truncation issues
*/

-- Recreate create_customer_account without LPAD truncation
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
  p_customer_restrictions jsonb DEFAULT '[]'::jsonb,
  p_family_members jsonb DEFAULT '[]'::jsonb
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_customer_id text;
  v_customer customers;
  v_created_family_members jsonb;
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
    -- Generate new customer ID using sequence (thread-safe, no truncation)
    v_customer_id := 'CUST-' || nextval('customers_customer_id_seq')::text;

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

  -- Create family members if provided
  IF jsonb_array_length(p_family_members) > 0 THEN
    SELECT create_family_members_batch(v_customer.id, p_family_members)
    INTO v_created_family_members;
  ELSE
    v_created_family_members := '[]'::jsonb;
  END IF;

  -- Return customer data with restrictions and family members
  RETURN json_build_object(
    'customer', row_to_json(v_customer),
    'restrictions', v_customer.customer_restrictions,
    'family_members', v_created_family_members
  );
END;
$$;

-- Ensure grants are correct
GRANT EXECUTE ON FUNCTION create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, uuid, jsonb, jsonb
) TO anon, authenticated;
