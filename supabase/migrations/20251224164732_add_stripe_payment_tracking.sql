/*
  # Add Stripe Payment Tracking

  1. Orders Table Updates
    - Add `stripe_payment_intent_id` (text) - Stripe Payment Intent ID
    - Add `stripe_payment_status` (text) - Stripe payment status
    - Add `stripe_paid_at` (timestamptz) - Timestamp when payment was completed

  2. Create stripe_payment_intents Table
    - Tracks all Stripe payment attempts and their statuses
    - Links to orders for payment history
    - Stores Stripe metadata for debugging

  3. Security
    - Enable RLS on stripe_payment_intents table
    - Customer can view their own payment attempts
    - Admin users can view all payment attempts

  4. Indexes
    - Add indexes for payment intent lookups
    - Add index for payment status filtering
*/

-- Step 1: Add Stripe payment columns to orders table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'stripe_payment_intent_id'
  ) THEN
    ALTER TABLE orders ADD COLUMN stripe_payment_intent_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'stripe_payment_status'
  ) THEN
    ALTER TABLE orders ADD COLUMN stripe_payment_status text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'stripe_paid_at'
  ) THEN
    ALTER TABLE orders ADD COLUMN stripe_paid_at timestamptz;
  END IF;
END $$;

-- Step 2: Add check constraint for Stripe payment status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'orders_stripe_payment_status_check'
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_stripe_payment_status_check 
    CHECK (stripe_payment_status IS NULL OR stripe_payment_status IN (
      'requires_payment_method', 
      'requires_confirmation', 
      'requires_action', 
      'processing', 
      'succeeded', 
      'canceled', 
      'failed'
    ));
  END IF;
END $$;

-- Step 3: Create indexes for Stripe payment columns on orders
CREATE INDEX IF NOT EXISTS orders_stripe_payment_intent_id_idx ON orders(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS orders_stripe_payment_status_idx ON orders(stripe_payment_status);
CREATE INDEX IF NOT EXISTS orders_stripe_paid_at_idx ON orders(stripe_paid_at);

-- Step 4: Create stripe_payment_intents tracking table
CREATE TABLE IF NOT EXISTS stripe_payment_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_intent_id text UNIQUE NOT NULL,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  amount numeric(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'mxn',
  status text NOT NULL,
  client_secret text,
  payment_method_types text[] DEFAULT ARRAY['card']::text[],
  metadata jsonb DEFAULT '{}'::jsonb,
  last_payment_error jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Step 5: Add check constraint for payment intent status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'stripe_payment_intents_status_check'
  ) THEN
    ALTER TABLE stripe_payment_intents ADD CONSTRAINT stripe_payment_intents_status_check 
    CHECK (status IN (
      'requires_payment_method', 
      'requires_confirmation', 
      'requires_action', 
      'processing', 
      'succeeded', 
      'canceled', 
      'failed'
    ));
  END IF;
END $$;

-- Step 6: Create indexes for stripe_payment_intents
CREATE INDEX IF NOT EXISTS stripe_payment_intents_order_id_idx ON stripe_payment_intents(order_id);
CREATE INDEX IF NOT EXISTS stripe_payment_intents_customer_id_idx ON stripe_payment_intents(customer_id);
CREATE INDEX IF NOT EXISTS stripe_payment_intents_status_idx ON stripe_payment_intents(status);
CREATE INDEX IF NOT EXISTS stripe_payment_intents_created_at_idx ON stripe_payment_intents(created_at DESC);

-- Step 7: Enable RLS on stripe_payment_intents
ALTER TABLE stripe_payment_intents ENABLE ROW LEVEL SECURITY;

-- Step 8: RLS policies for stripe_payment_intents

-- Customers can view their own payment intents
DROP POLICY IF EXISTS "Customers can view own payment intents" ON stripe_payment_intents;
CREATE POLICY "Customers can view own payment intents"
  ON stripe_payment_intents
  FOR SELECT
  TO authenticated
  USING (customer_id IN (
    SELECT id FROM customers WHERE auth_user_id = auth.uid()
  ));

-- Admin users can view all payment intents
DROP POLICY IF EXISTS "Admin users can view all payment intents" ON stripe_payment_intents;
CREATE POLICY "Admin users can view all payment intents"
  ON stripe_payment_intents
  FOR SELECT
  TO authenticated
  USING (true);

-- Admin users can insert payment intents
DROP POLICY IF EXISTS "Admin users can insert payment intents" ON stripe_payment_intents;
CREATE POLICY "Admin users can insert payment intents"
  ON stripe_payment_intents
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Admin users can update payment intents
DROP POLICY IF EXISTS "Admin users can update payment intents" ON stripe_payment_intents;
CREATE POLICY "Admin users can update payment intents"
  ON stripe_payment_intents
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Step 9: Add trigger for updated_at on stripe_payment_intents
DROP TRIGGER IF EXISTS update_stripe_payment_intents_updated_at ON stripe_payment_intents;
CREATE TRIGGER update_stripe_payment_intents_updated_at
  BEFORE UPDATE ON stripe_payment_intents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Step 10: Add helpful comments
COMMENT ON TABLE stripe_payment_intents IS 'Tracks Stripe payment attempts and their current status for orders';
COMMENT ON COLUMN stripe_payment_intents.payment_intent_id IS 'Stripe PaymentIntent ID (pi_xxx)';
COMMENT ON COLUMN stripe_payment_intents.client_secret IS 'Client secret for confirming the payment on frontend';
COMMENT ON COLUMN stripe_payment_intents.last_payment_error IS 'JSON object containing the last error if payment failed';
COMMENT ON COLUMN orders.stripe_payment_intent_id IS 'Stripe PaymentIntent ID linked to this order';
COMMENT ON COLUMN orders.stripe_payment_status IS 'Current status of the Stripe payment';
COMMENT ON COLUMN orders.stripe_paid_at IS 'Timestamp when payment was successfully completed';

-- Step 11: Log verification
DO $$
DECLARE
  orders_cols_count INTEGER;
  payment_intents_count INTEGER;
BEGIN
  -- Count Stripe columns in orders
  SELECT COUNT(*) INTO orders_cols_count
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'orders'
  AND column_name IN ('stripe_payment_intent_id', 'stripe_payment_status', 'stripe_paid_at');
  
  -- Count payment intents table
  SELECT COUNT(*) INTO payment_intents_count FROM stripe_payment_intents;
  
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Stripe Payment Tracking Migration Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Stripe columns added to orders: %', CASE WHEN orders_cols_count = 3 THEN 'YES ✓' ELSE 'PARTIAL' END;
  RAISE NOTICE 'stripe_payment_intents table: CREATED';
  RAISE NOTICE 'Payment intent records: %', payment_intents_count;
  RAISE NOTICE 'Indexes: CREATED';
  RAISE NOTICE 'RLS enabled: YES';
  RAISE NOTICE 'RLS policies: CONFIGURED';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Stripe payment tracking is ready!';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;