/*
  # Add Family Member Batch Creation Function

  1. New Function
    - `create_family_members_batch`: Create multiple family members in one call
    - Accepts customer_id and array of family member data
    - Validates max 5 members per customer
    - Returns array of created family members

  2. Updates to create_customer_account
    - Add optional p_family_members parameter
    - Call batch creation if family members provided
    - Return both customer and family member data

  3. Security
    - Function is SECURITY DEFINER
    - Grants for anon and authenticated users
*/

-- Create function to generate family member IDs
CREATE OR REPLACE FUNCTION generate_family_member_id()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  max_number integer;
  next_number integer;
BEGIN
  SELECT COALESCE(MAX(SUBSTRING(family_member_id FROM 4)::integer), 0)
  INTO max_number
  FROM family_members
  WHERE family_member_id ~ '^FM-[0-9]+$';
  
  next_number := max_number + 1;
  RETURN 'FM-' || LPAD(next_number::text, 4, '0');
END;
$$;

-- Create function to batch create family members
CREATE OR REPLACE FUNCTION create_family_members_batch(
  p_customer_id uuid,
  p_family_members jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_member jsonb;
  v_created_members jsonb := '[]'::jsonb;
  v_family_member_id text;
  v_count integer;
BEGIN
  -- Validate customer exists
  IF NOT EXISTS (SELECT 1 FROM customers WHERE id = p_customer_id) THEN
    RAISE EXCEPTION 'Customer does not exist';
  END IF;

  -- Get current count of family members for this customer
  SELECT COUNT(*) INTO v_count
  FROM family_members
  WHERE customer_id = p_customer_id;

  -- Validate total count won't exceed 5
  IF v_count + jsonb_array_length(p_family_members) > 5 THEN
    RAISE EXCEPTION 'Customer can have a maximum of 5 family members';
  END IF;

  -- Loop through each family member in the array
  FOR v_member IN SELECT * FROM jsonb_array_elements(p_family_members)
  LOOP
    -- Generate family member ID
    v_family_member_id := generate_family_member_id();

    -- Insert family member
    INSERT INTO family_members (
      family_member_id,
      customer_id,
      family_member_name,
      family_member_restrictions
    ) VALUES (
      v_family_member_id,
      p_customer_id,
      v_member->>'family_member_name',
      COALESCE(
        ARRAY(SELECT jsonb_array_elements_text(v_member->'family_member_restrictions')),
        ARRAY[]::text[]
      )
    );

    -- Add to created members array
    v_created_members := v_created_members || jsonb_build_object(
      'family_member_id', v_family_member_id,
      'family_member_name', v_member->>'family_member_name',
      'family_member_restrictions', v_member->'family_member_restrictions'
    );
  END LOOP;

  RETURN v_created_members;
END;
$$;

-- Update create_customer_account to support family members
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
    -- Generate new customer ID using sequence (thread-safe)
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

  -- Create family members if provided
  IF jsonb_array_length(p_family_members) > 0 THEN
    v_created_family_members := create_family_members_batch(v_customer.id, p_family_members);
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

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION generate_family_member_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_family_members_batch(uuid, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, uuid, jsonb, jsonb
) TO anon, authenticated;
