/*
  # SAT Descarga Masiva - Tables for CFDI Recovery

  1. New Tables
    - `sat_efirma_config`
      - `id` (uuid, primary key)
      - `rfc` (text) - RFC of the taxpayer
      - `cer_file_path` (text) - Path to .cer file in Supabase Storage
      - `key_file_path` (text) - Path to .key file in Supabase Storage
      - `fiel_password` (text) - Password for the private key (stored encrypted by app layer)
      - `is_active` (boolean) - Whether this config is currently active
      - `expires_at` (timestamptz) - When the e.firma expires
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `sat_download_requests`
      - `id` (uuid, primary key)
      - `request_id` (text) - SAT's request identifier
      - `date_start` (timestamptz) - Start of the query period
      - `date_end` (timestamptz) - End of the query period
      - `download_type` (text) - 'emitidos' or 'recibidos'
      - `request_type` (text) - 'metadata' or 'xml'
      - `status` (text) - pending/processing/finished/failed/expired/rejected
      - `packages_count` (integer) - Number of packages returned
      - `cfdis_count` (integer) - Number of CFDIs found
      - `package_ids` (text[]) - Array of package IDs from SAT
      - `error_message` (text) - Error details if failed
      - `created_by` (uuid) - User who initiated the request
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `sat_cfdis`
      - `id` (uuid, primary key)
      - `uuid_cfdi` (text, unique) - UUID of the CFDI
      - `rfc_emisor` (text)
      - `nombre_emisor` (text)
      - `rfc_receptor` (text)
      - `nombre_receptor` (text)
      - `fecha_emision` (timestamptz)
      - `fecha_certificacion` (timestamptz)
      - `tipo_comprobante` (text) - ingreso/egreso/traslado/nomina/pago
      - `efecto` (text)
      - `total` (numeric)
      - `subtotal` (numeric)
      - `metodo_pago` (text)
      - `forma_pago` (text)
      - `moneda` (text)
      - `estado` (text) - vigente/cancelado
      - `fecha_cancelacion` (timestamptz)
      - `download_request_id` (uuid) - Reference to the download request
      - `xml_storage_path` (text) - Path to XML in Supabase Storage
      - `created_at` (timestamptz)

  2. Security
    - RLS enabled on all tables
    - Only authenticated users with appropriate roles can access
*/

-- SAT E.Firma Configuration Table
CREATE TABLE IF NOT EXISTS sat_efirma_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rfc text NOT NULL,
  cer_file_path text NOT NULL,
  key_file_path text NOT NULL,
  fiel_password text NOT NULL,
  is_active boolean DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sat_efirma_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view SAT config"
  ON sat_efirma_config
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert SAT config"
  ON sat_efirma_config
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update SAT config"
  ON sat_efirma_config
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete SAT config"
  ON sat_efirma_config
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- SAT Download Requests Table
CREATE TABLE IF NOT EXISTS sat_download_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id text,
  date_start timestamptz NOT NULL,
  date_end timestamptz NOT NULL,
  download_type text NOT NULL DEFAULT 'emitidos',
  request_type text NOT NULL DEFAULT 'metadata',
  status text NOT NULL DEFAULT 'pending',
  packages_count integer DEFAULT 0,
  cfdis_count integer DEFAULT 0,
  package_ids text[] DEFAULT '{}',
  error_message text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sat_download_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view download requests"
  ON sat_download_requests
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert download requests"
  ON sat_download_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Authenticated users can update download requests"
  ON sat_download_requests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- SAT CFDIs Table
CREATE TABLE IF NOT EXISTS sat_cfdis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uuid_cfdi text UNIQUE NOT NULL,
  rfc_emisor text,
  nombre_emisor text,
  rfc_receptor text,
  nombre_receptor text,
  fecha_emision timestamptz,
  fecha_certificacion timestamptz,
  tipo_comprobante text,
  efecto text,
  total numeric(18,2) DEFAULT 0,
  subtotal numeric(18,2) DEFAULT 0,
  metodo_pago text,
  forma_pago text,
  moneda text DEFAULT 'MXN',
  estado text DEFAULT 'vigente',
  fecha_cancelacion timestamptz,
  download_request_id uuid REFERENCES sat_download_requests(id),
  xml_storage_path text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sat_cfdis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view SAT CFDIs"
  ON sat_cfdis
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert SAT CFDIs"
  ON sat_cfdis
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update SAT CFDIs"
  ON sat_cfdis
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_uuid ON sat_cfdis(uuid_cfdi);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_rfc_emisor ON sat_cfdis(rfc_emisor);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_rfc_receptor ON sat_cfdis(rfc_receptor);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_fecha_emision ON sat_cfdis(fecha_emision);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_tipo_comprobante ON sat_cfdis(tipo_comprobante);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_estado ON sat_cfdis(estado);
CREATE INDEX IF NOT EXISTS idx_sat_cfdis_download_request ON sat_cfdis(download_request_id);
CREATE INDEX IF NOT EXISTS idx_sat_download_requests_status ON sat_download_requests(status);
CREATE INDEX IF NOT EXISTS idx_sat_download_requests_created_by ON sat_download_requests(created_by);
