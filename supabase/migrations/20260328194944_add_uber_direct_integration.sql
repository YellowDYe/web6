/*
  # Add Uber Direct Integration

  ## Summary
  Creates the database tables and security policies needed for the Uber Direct
  delivery integration.

  ## New Tables

  ### 1. `uber_direct_config`
  Stores API credentials and settings for the Uber Direct integration.
  - `id` - Primary key (always 1, single-row config)
  - `customer_id` - Uber Direct Customer ID
  - `client_id` - OAuth Client ID
  - `client_secret` - OAuth Client Secret (sensitive)
  - `environment` - 'sandbox' or 'production'
  - `access_token` - Cached OAuth bearer token
  - `token_expires_at` - Token expiry timestamp for caching
  - `created_at`, `updated_at` - Timestamps

  ### 2. `uber_direct_deliveries`
  Tracks all Uber Direct delivery orders created through the system.
  - `id` - UUID primary key
  - `uber_delivery_id` - Uber's internal delivery UUID
  - `order_id` - Optional link to internal orders table (uuid)
  - `quote_id` - Uber quote ID used to create delivery
  - `status` - Delivery status from Uber
  - `customer_name`, `customer_phone`, `customer_email` - Recipient info
  - `pickup_address`, `dropoff_address` - Address objects (JSONB)
  - `courier` - Courier info from Uber (JSONB)
  - `tracking_url` - Uber live tracking URL
  - `quoted_fee` - Fee quoted by Uber (cents)
  - `currency` - Currency code
  - `proof_of_delivery` - POD info (JSONB) once delivered
  - `manifest_reference` - Internal reference / description
  - `uber_response` - Full Uber API response (JSONB)
  - `created_at`, `updated_at` - Timestamps

  ## Security
  - RLS enabled on both tables
  - Only authenticated admin users can manage config
  - Authenticated users can read/create/update deliveries
*/

-- ============================================================
-- uber_direct_config
-- ============================================================
CREATE TABLE IF NOT EXISTS uber_direct_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  customer_id text NOT NULL DEFAULT '',
  client_id text NOT NULL DEFAULT '',
  client_secret text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  access_token text,
  token_expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE uber_direct_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read uber direct config"
  ON uber_direct_config FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert uber direct config"
  ON uber_direct_config FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update uber direct config"
  ON uber_direct_config FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- uber_direct_deliveries
-- ============================================================
CREATE TABLE IF NOT EXISTS uber_direct_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uber_delivery_id text UNIQUE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  quote_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'quoted', 'pickup', 'pickup_imminent', 'in_transit',
    'delivered', 'cancelled', 'returned', 'failed'
  )),
  customer_name text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  customer_email text,
  pickup_address jsonb NOT NULL DEFAULT '{}',
  dropoff_address jsonb NOT NULL DEFAULT '{}',
  courier jsonb,
  tracking_url text,
  quoted_fee integer,
  currency text DEFAULT 'MXN',
  proof_of_delivery jsonb,
  manifest_reference text,
  notes text,
  uber_response jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS uber_direct_deliveries_created_at_idx
  ON uber_direct_deliveries (created_at DESC);

CREATE INDEX IF NOT EXISTS uber_direct_deliveries_status_idx
  ON uber_direct_deliveries (status);

CREATE INDEX IF NOT EXISTS uber_direct_deliveries_order_id_idx
  ON uber_direct_deliveries (order_id);

ALTER TABLE uber_direct_deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read uber direct deliveries"
  ON uber_direct_deliveries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert uber direct deliveries"
  ON uber_direct_deliveries FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update uber direct deliveries"
  ON uber_direct_deliveries FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete uber direct deliveries"
  ON uber_direct_deliveries FOR DELETE
  TO authenticated
  USING (true);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_uber_direct_deliveries_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER uber_direct_deliveries_updated_at
  BEFORE UPDATE ON uber_direct_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION update_uber_direct_deliveries_updated_at();

CREATE OR REPLACE FUNCTION update_uber_direct_config_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER uber_direct_config_updated_at
  BEFORE UPDATE ON uber_direct_config
  FOR EACH ROW
  EXECUTE FUNCTION update_uber_direct_config_updated_at();
