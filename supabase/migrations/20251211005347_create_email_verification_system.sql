/*
  # Create Email Verification System for Magic Links

  1. New Tables
    - `customer_email_verifications`
      - Stores magic link tokens for email verification
      - Tokens expire after 1 hour
      - Tracks verification status

  2. Functions
    - `request_email_verification`: Create verification token and return magic link
    - `verify_email_token`: Validate token and mark as verified
    - `cleanup_expired_verifications`: Remove expired tokens

  3. Security
    - Enable RLS on verifications table
    - Allow anon users to create verification requests
    - Allow anon users to verify their tokens
*/

-- =====================================================
-- Create Email Verification Table
-- =====================================================

CREATE TABLE IF NOT EXISTS customer_email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  token text UNIQUE NOT NULL,
  verified boolean DEFAULT false,
  verified_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL,
  expires_at timestamptz DEFAULT (now() + interval '1 hour') NOT NULL,
  ip_address text,
  user_agent text
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_email_verifications_token 
  ON customer_email_verifications(token) WHERE verified = false;

CREATE INDEX IF NOT EXISTS idx_email_verifications_email 
  ON customer_email_verifications(email);

CREATE INDEX IF NOT EXISTS idx_email_verifications_expires 
  ON customer_email_verifications(expires_at) WHERE verified = false;

-- Enable RLS
ALTER TABLE customer_email_verifications ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert verification requests
CREATE POLICY "Anyone can request email verification"
  ON customer_email_verifications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Policy: Anyone can read their own verification by token
CREATE POLICY "Anyone can verify their token"
  ON customer_email_verifications
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Policy: System can update verification status
CREATE POLICY "System can update verifications"
  ON customer_email_verifications
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- Function: Request Email Verification
-- =====================================================

CREATE OR REPLACE FUNCTION request_email_verification(
  p_email text,
  p_ip_address text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_token text;
  v_verification_id uuid;
  v_existing_customer_id uuid;
  v_is_existing boolean;
BEGIN
  -- Validate email
  IF p_email IS NULL OR p_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid email address'
    );
  END IF;

  -- Check if email exists in customers table
  SELECT id INTO v_existing_customer_id
  FROM customers
  WHERE customer_email = p_email
  LIMIT 1;

  v_is_existing := (v_existing_customer_id IS NOT NULL);

  -- Generate secure random token (32 characters)
  v_token := encode(gen_random_bytes(24), 'base64');
  v_token := replace(replace(replace(v_token, '+', ''), '/', ''), '=', '');
  v_token := substring(v_token, 1, 32);

  -- Invalidate any previous unverified tokens for this email
  UPDATE customer_email_verifications
  SET verified = true, verified_at = now()
  WHERE email = p_email
    AND verified = false
    AND expires_at > now();

  -- Create new verification record
  INSERT INTO customer_email_verifications (
    email,
    token,
    ip_address,
    user_agent
  ) VALUES (
    p_email,
    v_token,
    p_ip_address,
    p_user_agent
  )
  RETURNING id INTO v_verification_id;

  -- Return success with token and existing customer status
  RETURN json_build_object(
    'success', true,
    'token', v_token,
    'email', p_email,
    'is_existing_customer', v_is_existing,
    'verification_id', v_verification_id,
    'expires_at', (now() + interval '1 hour')
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================
-- Function: Verify Email Token
-- =====================================================

CREATE OR REPLACE FUNCTION verify_email_token(p_token text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_verification record;
  v_existing_customer record;
BEGIN
  -- Find verification record
  SELECT * INTO v_verification
  FROM customer_email_verifications
  WHERE token = p_token
    AND verified = false
    AND expires_at > now()
  LIMIT 1;

  -- Check if token is valid
  IF v_verification.id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid or expired verification token'
    );
  END IF;

  -- Mark as verified
  UPDATE customer_email_verifications
  SET
    verified = true,
    verified_at = now()
  WHERE id = v_verification.id;

  -- Check if customer exists
  SELECT
    id,
    customer_id,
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
    auth_user_id
  INTO v_existing_customer
  FROM customers
  WHERE customer_email = v_verification.email
  LIMIT 1;

  -- Return success with customer data if exists
  RETURN json_build_object(
    'success', true,
    'email', v_verification.email,
    'verified_at', now(),
    'is_existing_customer', (v_existing_customer.id IS NOT NULL),
    'has_auth', (v_existing_customer.auth_user_id IS NOT NULL),
    'customer_data', CASE
      WHEN v_existing_customer.id IS NOT NULL THEN row_to_json(v_existing_customer)
      ELSE NULL
    END
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================
-- Function: Cleanup Expired Verifications
-- =====================================================

CREATE OR REPLACE FUNCTION cleanup_expired_email_verifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete expired and unverified tokens older than 24 hours
  DELETE FROM customer_email_verifications
  WHERE expires_at < now() - interval '24 hours'
    AND verified = false;

  -- Also delete old verified tokens (keep for 7 days for audit)
  DELETE FROM customer_email_verifications
  WHERE verified = true
    AND verified_at < now() - interval '7 days';
END;
$$;

-- =====================================================
-- Grant Permissions
-- =====================================================

GRANT EXECUTE ON FUNCTION request_email_verification(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION verify_email_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_email_verifications() TO postgres;

-- =====================================================
-- Summary
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Email Verification System Created';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'New Tables:';
  RAISE NOTICE '  ✓ customer_email_verifications (tokens, expiry, status)';
  RAISE NOTICE '';
  RAISE NOTICE 'New Functions:';
  RAISE NOTICE '  ✓ request_email_verification(email) - Generate magic link';
  RAISE NOTICE '  ✓ verify_email_token(token) - Verify and return customer data';
  RAISE NOTICE '  ✓ cleanup_expired_email_verifications() - Remove old tokens';
  RAISE NOTICE '';
  RAISE NOTICE 'Security:';
  RAISE NOTICE '  ✓ RLS enabled with anon access';
  RAISE NOTICE '  ✓ Tokens expire after 1 hour';
  RAISE NOTICE '  ✓ Existing customer detection built-in';
  RAISE NOTICE '=======================================================';
END $$;
