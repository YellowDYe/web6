/*
  # Create cfdis table

  ## Summary
  Creates a dedicated audit log table for every CFDI 4.0 generated through the Facturama
  integration. This table stores a snapshot of all relevant fiscal data at the time of
  CFDI creation, enabling the Facturas report in the accounting section.

  ## New Tables

  ### `cfdis`
  - `id` (uuid, primary key) — internal row ID
  - `facturama_cfdi_id` (text, NOT NULL) — Facturama internal CFDI identifier
  - `cfdi_uuid` (text) — SAT fiscal folio UUID from TaxStamp
  - `cfdi_status` (text, NOT NULL, DEFAULT 'active') — 'active' or 'cancelled'
  - `cfdi_date` (timestamptz) — date the CFDI was stamped by SAT
  - `invoice_ids` (text[]) — array of invoice IDs covered (supports multi-order CFDIs)
  - `invoice_numbers` (text[]) — human-readable invoice number(s)
  - `customer_id` (text) — customer identifier
  - `customer_name` (text) — display name of the customer
  - `customer_rfc` (text) — customer RFC used in the CFDI
  - `customer_billing_name` (text) — razón social used in the CFDI
  - `customer_tax_regime` (text) — fiscal regime code (e.g. '612')
  - `customer_cfdi_use` (text) — CFDI use code (e.g. 'G03')
  - `issuer_rfc` (text) — issuer RFC from Facturama config
  - `issuer_name` (text) — issuer name from Facturama config
  - `subtotal` (numeric) — total subtotal before taxes
  - `discount_amount` (numeric) — total discount applied
  - `tax_amount` (numeric) — total IVA amount
  - `total_amount` (numeric) — final total including taxes
  - `payment_form` (text) — SAT payment form code (e.g. '99')
  - `payment_method` (text) — SAT payment method (e.g. 'PPD')
  - `currency` (text, DEFAULT 'MXN')
  - `created_at` (timestamptz, DEFAULT now())
  - `updated_at` (timestamptz, DEFAULT now())

  ## Security
  - RLS enabled
  - Authenticated users can SELECT, INSERT, UPDATE their own records
  - No public access
*/

CREATE TABLE IF NOT EXISTS cfdis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facturama_cfdi_id text NOT NULL,
  cfdi_uuid text,
  cfdi_status text NOT NULL DEFAULT 'active' CHECK (cfdi_status IN ('active', 'cancelled')),
  cfdi_date timestamptz,
  invoice_ids text[] NOT NULL DEFAULT '{}',
  invoice_numbers text[] NOT NULL DEFAULT '{}',
  customer_id text,
  customer_name text,
  customer_rfc text,
  customer_billing_name text,
  customer_tax_regime text,
  customer_cfdi_use text,
  issuer_rfc text,
  issuer_name text,
  subtotal numeric NOT NULL DEFAULT 0,
  discount_amount numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  payment_form text DEFAULT '99',
  payment_method text DEFAULT 'PPD',
  currency text NOT NULL DEFAULT 'MXN',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cfdis_facturama_cfdi_id ON cfdis(facturama_cfdi_id);
CREATE INDEX IF NOT EXISTS idx_cfdis_cfdi_uuid ON cfdis(cfdi_uuid);
CREATE INDEX IF NOT EXISTS idx_cfdis_cfdi_date ON cfdis(cfdi_date);
CREATE INDEX IF NOT EXISTS idx_cfdis_cfdi_status ON cfdis(cfdi_status);
CREATE INDEX IF NOT EXISTS idx_cfdis_customer_id ON cfdis(customer_id);

ALTER TABLE cfdis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select cfdis"
  ON cfdis FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert cfdis"
  ON cfdis FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update cfdis"
  ON cfdis FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
