/*
  # Create IMSS/IDSE Integration Tables

  1. New Tables
    - `idse_credentials`
      - Stores IDSE digital certificate references (.pfx) and NPIE credentials
      - Encrypted password storage
      - Certificate validity tracking
    - `imss_movements`
      - Individual employee movements: Altas, Bajas, Modificaciones de Salario
      - Tracks movement type, effective date, SDI, status
    - `imss_movement_batches`
      - Groups movements into submission batches
      - Tracks submission date, response acuse, batch number
      - Links to individual movements

  2. Security
    - RLS enabled on all tables
    - Restricted to authenticated users
*/

-- IDSE Credentials table
CREATE TABLE IF NOT EXISTS idse_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean DEFAULT true,
  credential_type text NOT NULL DEFAULT 'efirma',
  registro_patronal text NOT NULL,
  npie_usuario text,
  npie_password_encrypted text,
  certificate_file_path text,
  certificate_serial text,
  certificate_valid_from timestamptz,
  certificate_valid_to timestamptz,
  private_key_file_path text,
  pfx_file_path text,
  pfx_password_encrypted text,
  last_used_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE idse_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view idse credentials"
  ON idse_credentials
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert idse credentials"
  ON idse_credentials
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update idse credentials"
  ON idse_credentials
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete idse credentials"
  ON idse_credentials
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- IMSS Movement Batches table
CREATE TABLE IF NOT EXISTS imss_movement_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number text,
  registro_patronal text NOT NULL,
  submission_date timestamptz,
  status text NOT NULL DEFAULT 'pending',
  total_movements integer DEFAULT 0,
  accepted_count integer DEFAULT 0,
  rejected_count integer DEFAULT 0,
  acuse_xml text,
  acuse_number text,
  error_message text,
  response_raw text,
  submitted_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE imss_movement_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view imss batches"
  ON imss_movement_batches
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert imss batches"
  ON imss_movement_batches
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update imss batches"
  ON imss_movement_batches
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete imss batches"
  ON imss_movement_batches
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- IMSS Movements table
CREATE TABLE IF NOT EXISTS imss_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid REFERENCES imss_movement_batches(id) ON DELETE SET NULL,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  movement_type text NOT NULL,
  effective_date date NOT NULL,
  nss text NOT NULL,
  curp text NOT NULL,
  employee_name text NOT NULL,
  sdi numeric(12,2) NOT NULL,
  sdi_anterior numeric(12,2),
  tipo_trabajador text DEFAULT '1',
  tipo_salario text DEFAULT '0',
  jornada_reducida text,
  umf text,
  status text NOT NULL DEFAULT 'pending',
  response_code text,
  response_message text,
  acuse_individual text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE imss_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view imss movements"
  ON imss_movements
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert imss movements"
  ON imss_movements
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update imss movements"
  ON imss_movements
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete imss movements"
  ON imss_movements
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_imss_movements_employee ON imss_movements(employee_id);
CREATE INDEX IF NOT EXISTS idx_imss_movements_batch ON imss_movements(batch_id);
CREATE INDEX IF NOT EXISTS idx_imss_movements_status ON imss_movements(status);
CREATE INDEX IF NOT EXISTS idx_imss_movement_batches_status ON imss_movement_batches(status);
