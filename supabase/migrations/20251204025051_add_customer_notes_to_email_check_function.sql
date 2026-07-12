/*
  # Add customer_notes to Email Check Function
  
  ## Overview
  Updates the `check_customer_email_exists` function to include `customer_notes` 
  in the returned customer data for sign-up pre-population.
  
  ## Changes
  1. Modifies `check_customer_email_exists` function to return `customer_notes` field
  2. Ensures existing customers' notes are available during sign-up
  
  ## Impact
  - Customers signing up with existing email will see their notes pre-populated
  - No breaking changes - only adds an additional field to the response
*/

-- Update function to include customer_notes in returned data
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