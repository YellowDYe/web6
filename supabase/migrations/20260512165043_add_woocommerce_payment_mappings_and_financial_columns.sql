/*
  # WooCommerce Payment Mappings + Financial Columns on Order Imports

  ## Summary
  This migration does two things:

  ### 1. New Table: woocommerce_payment_mappings
  Maps WooCommerce payment gateway IDs (e.g. "woo-mercado-pago-custom") to your
  internal human-readable labels (e.g. "Mercado Pago"). Same cross-mapping pattern
  as woocommerce_shipping_mappings.

  Columns:
  - id (uuid PK)
  - wc_method_id (text, UNIQUE) — raw gateway slug from WC payload
  - method_title (text) — display name WooCommerce sends (e.g. "Débito o crédito")
  - internal_label (text) — your own label (e.g. "Mercado Pago", "PayPal")
  - is_active (boolean, default true)
  - created_at, updated_at

  Pre-seeded with two common Mexican gateways.

  ### 2. Extended Table: woocommerce_order_imports
  Adds nullable financial columns extracted from the WC order payload at import time.
  This avoids re-parsing raw_payload JSON later and makes data queryable/displayable.

  New columns:
  - payment_method        (text)      — raw gateway ID
  - payment_method_title  (text)      — display name from WC
  - payment_date          (timestamptz) — from date_paid
  - payment_transaction_id (text)     — MP Payment ID or WC transaction_id
  - payment_fee           (numeric)   — gateway commission (e.g. Mercado Pago fee)
  - total_amount          (numeric)   — order total
  - cart_tax              (numeric)   — IVA amount
  - tax_rate_percent      (numeric)   — IVA rate (e.g. 16)
  - discount_total        (numeric)   — coupon/discount amount
  - coupon_codes          (text[])    — array of applied coupon codes
  - shipping_total        (numeric)   — shipping charged
  - currency              (text)      — e.g. MXN
  - wc_billing_colonia    (text)      — from meta_data._billing_wooccm12

  ### Security
  - RLS enabled on woocommerce_payment_mappings
  - Authenticated users with service role can manage mappings
*/

-- ── 1. Create woocommerce_payment_mappings ────────────────────────────────────

CREATE TABLE IF NOT EXISTS woocommerce_payment_mappings (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wc_method_id text NOT NULL,
  method_title text NOT NULL DEFAULT '',
  internal_label text NOT NULL DEFAULT '',
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'woocommerce_payment_mappings'
      AND constraint_name = 'woocommerce_payment_mappings_wc_method_id_key'
  ) THEN
    ALTER TABLE woocommerce_payment_mappings
      ADD CONSTRAINT woocommerce_payment_mappings_wc_method_id_key UNIQUE (wc_method_id);
  END IF;
END $$;

ALTER TABLE woocommerce_payment_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select payment mappings"
  ON woocommerce_payment_mappings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert payment mappings"
  ON woocommerce_payment_mappings FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update payment mappings"
  ON woocommerce_payment_mappings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete payment mappings"
  ON woocommerce_payment_mappings FOR DELETE
  TO authenticated
  USING (true);

-- Pre-seed common Mexican gateways
INSERT INTO woocommerce_payment_mappings (wc_method_id, method_title, internal_label)
VALUES
  ('woo-mercado-pago-custom', 'Débito o crédito', 'Mercado Pago'),
  ('paypal', 'PayPal', 'PayPal')
ON CONFLICT (wc_method_id) DO NOTHING;

-- ── 2. Extend woocommerce_order_imports ───────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'payment_method') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN payment_method text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'payment_method_title') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN payment_method_title text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'payment_date') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN payment_date timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'payment_transaction_id') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN payment_transaction_id text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'payment_fee') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN payment_fee numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'total_amount') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN total_amount numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'cart_tax') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN cart_tax numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'tax_rate_percent') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN tax_rate_percent numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'discount_total') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN discount_total numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'coupon_codes') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN coupon_codes text[];
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'shipping_total') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN shipping_total numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'currency') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN currency text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'woocommerce_order_imports' AND column_name = 'wc_billing_colonia') THEN
    ALTER TABLE woocommerce_order_imports ADD COLUMN wc_billing_colonia text;
  END IF;
END $$;
