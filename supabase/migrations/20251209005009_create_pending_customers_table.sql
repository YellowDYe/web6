/*
  # Create Pending Customers Table for Email Verification

  1. New Tables
    - `pending_customers`
      - Stores customer signup data temporarily until email is verified
      - Automatically expires after 48 hours
      - Links to auth.users via auth_user_id

  2. Security
    - Enable RLS on `pending_customers` table
    - Policy allows users to read only their own pending data
    - Service role can manage all records

  3. Cleanup
    - Automatic deletion of expired records (48+ hours old)
    - Records deleted after successful customer creation
*/

-- Create pending_customers table
CREATE TABLE IF NOT EXISTS pending_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  email text NOT NULL,
  nombre text NOT NULL,
  apellidos text,
  telefono text,
  rfc text,
  razon_social text,
  regimen_fiscal text,
  uso_cfdi text DEFAULT 'G03',
  codigo_postal text,
  estado text,
  ciudad text,
  colonia text,
  calle text,
  numero_exterior text,
  numero_interior text,
  referencias text,
  customer_notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  expires_at timestamptz DEFAULT (now() + interval '48 hours') NOT NULL,
  UNIQUE(auth_user_id),
  UNIQUE(email)
);

-- Enable RLS
ALTER TABLE pending_customers ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own pending data
CREATE POLICY "Users can read own pending data"
  ON pending_customers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);

-- Policy: Service role can insert
CREATE POLICY "Service role can insert pending customers"
  ON pending_customers
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Policy: Service role can delete
CREATE POLICY "Service role can delete pending customers"
  ON pending_customers
  FOR DELETE
  TO service_role
  USING (true);

-- Function to clean up expired pending customers
CREATE OR REPLACE FUNCTION cleanup_expired_pending_customers()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete expired pending customers
  DELETE FROM pending_customers
  WHERE expires_at < now();

  -- Also delete auth users who have expired pending records
  -- (auth user was created but customer record was never completed)
  DELETE FROM auth.users
  WHERE id IN (
    SELECT auth_user_id
    FROM pending_customers
    WHERE expires_at < now()
  );
END;
$$;

-- Create index for faster cleanup queries
CREATE INDEX IF NOT EXISTS idx_pending_customers_expires_at
  ON pending_customers(expires_at);

CREATE INDEX IF NOT EXISTS idx_pending_customers_auth_user_id
  ON pending_customers(auth_user_id);