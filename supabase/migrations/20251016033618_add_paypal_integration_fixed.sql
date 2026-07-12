/*
  # Add PayPal Invoice Integration
  
  ## Overview
  This migration adds PayPal integration support for invoicing, allowing
  the system to create, send, and manage PayPal invoices directly from
  the order management system.
  
  ## What This Migration Does
  
  1. **Invoice Table Updates**
     - Adds `paypal_invoice_id` (text) - Stores PayPal's unique invoice identifier
     - Adds `paypal_invoice_status` (text) - Tracks PayPal invoice status separately (draft, sent, paid, cancelled, refunded)
     - Adds `paypal_sent_at` (timestamptz) - Timestamp when invoice was sent via PayPal
     - Adds `paypal_invoice_number` (text) - PayPal's own invoice number format
     - Adds check constraint for valid PayPal invoice statuses
  
  2. **PayPal Configuration Table**
     - Creates `paypal_config` table for storing PayPal API credentials
     - Columns: id, client_id, client_secret, environment (sandbox/production), is_active
     - Ensures secure storage of credentials in database
     - Single-row configuration with unique constraint
  
  3. **Security**
     - Enable RLS on `paypal_config` table
     - Add policies for authenticated users to manage configuration
     - Follows same security pattern as email_configuration table
  
  4. **Indexes**
     - Add index on paypal_invoice_id for fast lookups
     - Add index on paypal_invoice_status for filtering
  
  ## Important Notes
  - PayPal invoice creation is manual via "Formatos Paypal" button
  - Webhook endpoint exists at: /functions/v1/paypal-webhook
  - Draft invoices must be reviewed before sending
  - Validation prevents sending if order cancelled or email missing
*/

-- Step 1: Add PayPal-related columns to invoices table
DO $$
BEGIN
  -- Add paypal_invoice_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'paypal_invoice_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN paypal_invoice_id text;
  END IF;

  -- Add paypal_invoice_status column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'paypal_invoice_status'
  ) THEN
    ALTER TABLE invoices ADD COLUMN paypal_invoice_status text;
  END IF;

  -- Add paypal_sent_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'paypal_sent_at'
  ) THEN
    ALTER TABLE invoices ADD COLUMN paypal_sent_at timestamptz;
  END IF;

  -- Add paypal_invoice_number column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'paypal_invoice_number'
  ) THEN
    ALTER TABLE invoices ADD COLUMN paypal_invoice_number text;
  END IF;
END $$;

-- Step 2: Add check constraint for PayPal invoice status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'invoices_paypal_status_check'
  ) THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_paypal_status_check 
    CHECK (paypal_invoice_status IS NULL OR paypal_invoice_status IN ('draft', 'sent', 'paid', 'cancelled', 'refunded', 'marked_as_paid', 'scheduled'));
  END IF;
END $$;

-- Step 3: Create indexes for PayPal columns
CREATE INDEX IF NOT EXISTS invoices_paypal_invoice_id_idx ON invoices(paypal_invoice_id);
CREATE INDEX IF NOT EXISTS invoices_paypal_invoice_status_idx ON invoices(paypal_invoice_status);
CREATE INDEX IF NOT EXISTS invoices_paypal_sent_at_idx ON invoices(paypal_sent_at);

-- Step 4: Create paypal_config table
CREATE TABLE IF NOT EXISTS paypal_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL DEFAULT '',
  client_secret text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'sandbox',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Step 5: Fix any invalid environment values before adding constraint
UPDATE paypal_config 
SET environment = 'sandbox' 
WHERE environment NOT IN ('sandbox', 'production');

-- Step 6: Add check constraint for environment
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'paypal_config_environment_check'
  ) THEN
    ALTER TABLE paypal_config ADD CONSTRAINT paypal_config_environment_check 
    CHECK (environment IN ('sandbox', 'production'));
  END IF;
END $$;

-- Step 7: Ensure only one active configuration exists
-- Create unique partial index to allow only one active config
CREATE UNIQUE INDEX IF NOT EXISTS paypal_config_active_unique 
ON paypal_config(is_active) 
WHERE is_active = true;

-- Step 8: Enable RLS on paypal_config table
ALTER TABLE paypal_config ENABLE ROW LEVEL SECURITY;

-- Step 9: Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Authenticated users can manage paypal config" ON paypal_config;
DROP POLICY IF EXISTS "Users can manage paypal configuration" ON paypal_config;

-- Step 10: Create comprehensive RLS policy for authenticated users
-- Following the pattern from email_configuration table
CREATE POLICY "Authenticated users can manage paypal config"
  ON paypal_config
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

-- Step 11: Create trigger for updated_at on paypal_config
DROP TRIGGER IF EXISTS update_paypal_config_updated_at ON paypal_config;
CREATE TRIGGER update_paypal_config_updated_at
  BEFORE UPDATE ON paypal_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Step 12: Insert default configuration if table is empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM paypal_config LIMIT 1) THEN
    INSERT INTO paypal_config (client_id, client_secret, environment, is_active)
    VALUES ('', '', 'sandbox', true);
  END IF;
END $$;

-- Step 13: Add helpful table comments
COMMENT ON TABLE paypal_config IS 'Stores PayPal API configuration including client credentials for invoice integration. Only one active configuration allowed at a time.';
COMMENT ON COLUMN invoices.paypal_invoice_id IS 'PayPal unique invoice identifier returned from their API';
COMMENT ON COLUMN invoices.paypal_invoice_status IS 'Current status of the invoice in PayPal system';
COMMENT ON COLUMN invoices.paypal_sent_at IS 'Timestamp when invoice was sent to customer via PayPal';
COMMENT ON COLUMN invoices.paypal_invoice_number IS 'PayPal generated invoice number';

-- Step 14: Refresh statistics
ANALYZE invoices;
ANALYZE paypal_config;

-- Step 15: Log verification results
DO $$
DECLARE
  config_count INTEGER;
  invoice_has_paypal_cols BOOLEAN;
BEGIN
  -- Count paypal_config records
  SELECT COUNT(*) INTO config_count FROM paypal_config;
  
  -- Verify PayPal columns in invoices
  SELECT COUNT(*) = 4 INTO invoice_has_paypal_cols
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'invoices'
  AND column_name IN ('paypal_invoice_id', 'paypal_invoice_status', 'paypal_sent_at', 'paypal_invoice_number');
  
  -- Log results
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'PayPal Integration Migration Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'paypal_config table: CREATED';
  RAISE NOTICE 'Configuration records: %', config_count;
  RAISE NOTICE 'PayPal columns added to invoices: %', CASE WHEN invoice_has_paypal_cols THEN 'YES ✓' ELSE 'NO ✗' END;
  RAISE NOTICE 'Indexes: CREATED';
  RAISE NOTICE 'RLS enabled: YES';
  RAISE NOTICE 'RLS policies: CONFIGURED';
  RAISE NOTICE 'Check constraints: ADDED';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'PayPal integration is ready!';
  RAISE NOTICE 'Configure credentials in Admin > Configuración';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;
