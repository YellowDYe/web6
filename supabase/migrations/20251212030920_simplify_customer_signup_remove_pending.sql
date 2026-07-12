/*
  # Simplify Customer Signup - Remove Pending Customers System

  1. New Functions
    - `create_customer_account()` - Single function to create/update customer account
      - Accepts all customer data and restrictions
      - Handles both new customers and existing customers linking auth
      - Returns complete customer record with restrictions

  2. Removed Infrastructure
    - Drop `pending_customers` table (no longer needed)
    - Drop `store_pending_customer()` function
    - Drop `complete_customer_registration()` function
    - Drop `cleanup_expired_pending_customers()` function
    - Remove all related indexes and RLS policies

  3. Benefits
    - Simplified flow: One function call instead of two
    - No temporary storage needed
    - Faster signup process
    - Less RLS policy complexity
*/

-- ============================================================================
-- STEP 1: Create New Simplified Function
-- ============================================================================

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
  v_restriction text;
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
      tax_regime = COALESCE(NULLIF(p_regimen_fiscal, ''), tax_regime)
    WHERE id = p_existing_customer_id
    RETURNING * INTO v_customer;

    -- Add any new restrictions for existing customer
    IF jsonb_array_length(p_customer_restrictions) > 0 THEN
      FOR v_restriction IN SELECT jsonb_array_elements_text(p_customer_restrictions)
      LOOP
        INSERT INTO customer_restrictions (customer_id, restriction)
        VALUES (p_existing_customer_id, v_restriction)
        ON CONFLICT (customer_id, restriction) DO NOTHING;
      END LOOP;
    END IF;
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
      cfdi_use,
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
      p_uso_cfdi,
      true,
      now()
    )
    RETURNING * INTO v_customer;

    -- Add restrictions for new customer
    IF jsonb_array_length(p_customer_restrictions) > 0 THEN
      FOR v_restriction IN SELECT jsonb_array_elements_text(p_customer_restrictions)
      LOOP
        INSERT INTO customer_restrictions (customer_id, restriction)
        VALUES (v_customer.id, v_restriction);
      END LOOP;
    END IF;
  END IF;

  -- Return customer data with restrictions
  RETURN json_build_object(
    'customer', row_to_json(v_customer),
    'restrictions', (
      SELECT COALESCE(json_agg(restriction), '[]'::json)
      FROM customer_restrictions
      WHERE customer_id = v_customer.id
    )
  );
END;
$$;

-- ============================================================================
-- STEP 2: Drop Pending Customers Infrastructure
-- ============================================================================

-- Drop functions that depend on pending_customers table
DROP FUNCTION IF EXISTS complete_customer_registration(uuid);
DROP FUNCTION IF EXISTS store_pending_customer(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb);
DROP FUNCTION IF EXISTS cleanup_expired_pending_customers();

-- Drop the pending_customers table (CASCADE will drop all policies and indexes)
DROP TABLE IF EXISTS pending_customers CASCADE;

-- ============================================================================
-- STEP 3: Grant Necessary Permissions
-- ============================================================================

-- Grant execute permission on the new function to authenticated users
GRANT EXECUTE ON FUNCTION create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) TO authenticated;