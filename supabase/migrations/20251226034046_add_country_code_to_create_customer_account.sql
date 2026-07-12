/*
  # Add country_code to create_customer_account function

  1. Problem
    - The create_customer_account function doesn't set country_code
    - This causes "null value in column country_code" errors
    - country_code column has NOT NULL constraint with default '+52'

  2. Solution
    - Add country_code field to jsonb_build_object with default value '+52'
    - Ensures all new customers have a valid country_code
*/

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
  v_family_member jsonb;
  v_slot integer;
  v_update_data jsonb;
BEGIN
  IF p_existing_customer_id IS NOT NULL THEN
    UPDATE customers
    SET
      auth_user_id = p_auth_user_id,
      email_verified = true,
      last_login = now(),
      updated_at = now(),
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

    IF v_customer IS NULL THEN
      RAISE EXCEPTION 'Failed to update existing customer %', p_existing_customer_id;
    END IF;
  ELSE
    -- Use sequence for thread-safe ID generation
    v_customer_id := 'CUST-' || LPAD(nextval('customers_customer_id_seq')::text, 4, '0');

    -- Build customer data with explicit id and country_code generation
    v_update_data := jsonb_build_object(
      'id', gen_random_uuid(),
      'auth_user_id', p_auth_user_id,
      'customer_id', v_customer_id,
      'customer_email', p_email,
      'customer_name', p_nombre,
      'customer_lastname', p_apellidos,
      'customer_phone', p_telefono,
      'country_code', '+52',
      'customer_postal_code', p_codigo_postal,
      'customer_colonia', p_colonia,
      'customer_street', p_calle,
      'customer_street_number', p_numero_exterior,
      'customer_interior_number', p_numero_interior,
      'customer_delegacion', p_ciudad,
      'customer_delivery_instructions', p_referencias,
      'customer_notes', p_customer_notes,
      'customer_restrictions', p_customer_restrictions,
      'billing_name', COALESCE(NULLIF(p_razon_social, ''), p_nombre || ' ' || p_apellidos),
      'rfc', p_rfc,
      'billing_postal_code', p_codigo_postal,
      'billing_neighborhood', p_colonia,
      'billing_street', p_calle,
      'billing_exterior_number', p_numero_exterior,
      'billing_interior_number', p_numero_interior,
      'billing_state', p_estado,
      'billing_municipality', p_ciudad,
      'tax_regime', p_regimen_fiscal,
      'email_verified', true,
      'last_login', now()
    );

    -- Add family members to the data
    v_slot := 1;
    FOR v_family_member IN SELECT * FROM jsonb_array_elements(p_family_members)
    LOOP
      IF v_slot <= 5 THEN
        v_update_data := v_update_data ||
          jsonb_build_object(
            'family_member_' || v_slot || '_name', v_family_member->>'family_member_name',
            'family_member_' || v_slot || '_restrictions', v_family_member->'family_member_restrictions'
          );
        v_slot := v_slot + 1;
      END IF;
    END LOOP;

    INSERT INTO customers SELECT * FROM jsonb_populate_record(null::customers, v_update_data)
    RETURNING * INTO v_customer;

    IF v_customer IS NULL THEN
      RAISE EXCEPTION 'Failed to create new customer';
    END IF;
  END IF;

  RETURN json_build_object(
    'customer', row_to_json(v_customer),
    'restrictions', v_customer.customer_restrictions,
    'family_members', jsonb_build_array()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, uuid, jsonb, jsonb
) TO anon, authenticated;