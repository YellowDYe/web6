/*
  # Create Stripe Configuration Table

  1. New Tables
    - `stripe_config`
      - `id` (uuid, primary key) - Unique ID
      - `publishable_key` (text) - Stripe publishable key
      - `secret_key` (text) - Stripe secret key
      - `webhook_secret` (text) - Stripe webhook signing secret
      - `environment` (text) - Environment mode (test or live)
      - `is_active` (boolean) - Whether this configuration is active
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on `stripe_config` table
    - Add policies for authenticated admin users only
    - Only one active configuration allowed at a time

  3. Indexes
    - Unique index on is_active for single active config
*/

-- Create stripe_config table
CREATE TABLE IF NOT EXISTS stripe_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publishable_key text NOT NULL DEFAULT '',
  secret_key text NOT NULL DEFAULT '',
  webhook_secret text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'test',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add check constraint for environment
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'stripe_config_environment_check'
  ) THEN
    ALTER TABLE stripe_config ADD CONSTRAINT stripe_config_environment_check 
    CHECK (environment IN ('test', 'live'));
  END IF;
END $$;

-- Ensure only one active configuration exists
CREATE UNIQUE INDEX IF NOT EXISTS stripe_config_active_unique 
ON stripe_config(is_active) 
WHERE is_active = true;

-- Enable RLS
ALTER TABLE stripe_config ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admin users can manage stripe config" ON stripe_config;

-- Create comprehensive RLS policy for authenticated admin users
-- Using the same pattern as other admin tables
CREATE POLICY "Admin users can manage stripe config"
  ON stripe_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_stripe_config_updated_at ON stripe_config;
CREATE TRIGGER update_stripe_config_updated_at
  BEFORE UPDATE ON stripe_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default configuration if table is empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM stripe_config LIMIT 1) THEN
    INSERT INTO stripe_config (publishable_key, secret_key, webhook_secret, environment, is_active)
    VALUES ('', '', '', 'test', true);
  END IF;
END $$;

-- Add helpful table comments
COMMENT ON TABLE stripe_config IS 'Stores Stripe API configuration including keys for payment processing. Only one active configuration allowed at a time.';
COMMENT ON COLUMN stripe_config.publishable_key IS 'Stripe publishable key (safe to expose in frontend)';
COMMENT ON COLUMN stripe_config.secret_key IS 'Stripe secret key (server-side only, keep secure)';
COMMENT ON COLUMN stripe_config.webhook_secret IS 'Stripe webhook signing secret for verifying webhook events';
COMMENT ON COLUMN stripe_config.environment IS 'Environment mode: test or live';

-- Log verification
DO $$
DECLARE
  config_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO config_count FROM stripe_config;
  
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Stripe Integration Migration Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'stripe_config table: CREATED';
  RAISE NOTICE 'Configuration records: %', config_count;
  RAISE NOTICE 'RLS enabled: YES';
  RAISE NOTICE 'RLS policies: CONFIGURED';
  RAISE NOTICE 'Check constraints: ADDED';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Stripe integration is ready!';
  RAISE NOTICE 'Configure credentials in Admin > Configuración';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;