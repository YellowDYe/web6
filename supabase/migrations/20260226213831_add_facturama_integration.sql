/*
  # Facturama CFDI 4.0 Integration

  ## Summary
  This migration adds all database objects required for the Facturama API integration
  to generate CFDI 4.0 electronic invoices (comprobantes fiscales digitales).

  ## New Tables
  - `facturama_config` – stores Facturama API credentials and issuer (emisor) information
    including username, password, RFC, tax regime, address, and default SAT product codes

  ## Modified Tables
  - `customers` – adds `cfdi_use` column to store the SAT "Uso CFDI" catalog code per customer (e.g. G03, P01)
  - `invoices` – adds `facturama_cfdi_id`, `facturama_cfdi_uuid`, `facturama_cfdi_status`,
    `facturama_cfdi_pdf_url`, `facturama_cfdi_xml_url`, and `facturama_cfdi_created_at` columns
    to track each generated CFDI document

  ## Security
  - RLS enabled on `facturama_config`
  - Only authenticated users can select/insert/update the config row
  - Customers and invoices inherit existing RLS policies
*/

-- ============================================================
-- 1. facturama_config table
-- ============================================================
CREATE TABLE IF NOT EXISTS facturama_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL DEFAULT '',
  password text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'sandbox'
    CHECK (environment IN ('sandbox', 'production')),
  -- Emisor (issuer) data stored in config
  issuer_rfc text NOT NULL DEFAULT '',
  issuer_name text NOT NULL DEFAULT '',
  issuer_tax_regime text NOT NULL DEFAULT '',
  issuer_street text NOT NULL DEFAULT '',
  issuer_exterior_number text NOT NULL DEFAULT '',
  issuer_interior_number text NOT NULL DEFAULT '',
  issuer_neighborhood text NOT NULL DEFAULT '',
  issuer_municipality text NOT NULL DEFAULT '',
  issuer_state text NOT NULL DEFAULT '',
  issuer_postal_code text NOT NULL DEFAULT '',
  -- Default SAT product/service codes used for all line items
  default_product_key text NOT NULL DEFAULT '50192200',
  default_unit_key text NOT NULL DEFAULT 'E48',
  default_unit_name text NOT NULL DEFAULT 'Unidad de servicio',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS facturama_config_active_idx
  ON facturama_config (is_active)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS facturama_config_environment_idx ON facturama_config (environment);

ALTER TABLE facturama_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select facturama config"
  ON facturama_config FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert facturama config"
  ON facturama_config FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update facturama config"
  ON facturama_config FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_facturama_config_updated_at()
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

DROP TRIGGER IF EXISTS set_facturama_config_updated_at ON facturama_config;
CREATE TRIGGER set_facturama_config_updated_at
  BEFORE UPDATE ON facturama_config
  FOR EACH ROW EXECUTE FUNCTION update_facturama_config_updated_at();

-- ============================================================
-- 2. Add cfdi_use to customers
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'cfdi_use'
  ) THEN
    ALTER TABLE customers ADD COLUMN cfdi_use text NOT NULL DEFAULT 'G03';
  END IF;
END $$;

-- ============================================================
-- 3. Add Facturama CFDI columns to invoices
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_uuid'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_uuid text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_status'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_status text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_pdf_url'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_pdf_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_xml_url'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_xml_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'facturama_cfdi_created_at'
  ) THEN
    ALTER TABLE invoices ADD COLUMN facturama_cfdi_created_at timestamptz;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS invoices_facturama_cfdi_id_idx ON invoices (facturama_cfdi_id);
CREATE INDEX IF NOT EXISTS invoices_facturama_cfdi_uuid_idx ON invoices (facturama_cfdi_uuid);
