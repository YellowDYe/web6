/*
  # Create IMSS Emisiones, Confronta, and SUA tables

  1. New Tables
    - `imss_emisiones` - Stores parsed EMA/EBA emission files from IMSS
      - `id` (uuid, primary key)
      - `tipo` (text) - 'EMA' or 'EBA'
      - `periodo_mes` (integer) - Month for EMA
      - `periodo_bimestre` (integer) - Bimester for EBA
      - `periodo_anio` (integer) - Year
      - `registro_patronal` (text) - Employer registration
      - `archivo_nombre` (text) - Original filename
      - `total_registros` (integer) - Number of parsed records
      - `total_cuotas` (numeric) - Total amount of quotes in the emission
      - `status` (text) - 'uploaded', 'parsed', 'confronted'

    - `imss_emision_detalle` - Per-worker emission detail
      - `id` (uuid, primary key)
      - `emision_id` (uuid, FK) - Parent emission
      - `nss` (text) - Worker NSS
      - `nombre_imss` (text) - Worker name per IMSS
      - `sdi_imss` (numeric) - SDI per IMSS
      - `dias_cotizados` (integer) - Days contributed
      - Individual quota columns for each IMSS branch
      - `total_patron`, `total_obrero`, `total` (numeric) - Totals

    - `imss_confrontas` - Comparison results between system and IMSS
      - `id` (uuid, primary key)
      - `emision_id` (uuid, FK) - Source emission
      - `tipo` (text) - 'EMA' or 'EBA'
      - Period columns
      - `total_trabajadores` (integer)
      - `total_con_diferencia` (integer)
      - `total_sistema`, `total_imss`, `diferencia_total` (numeric)
      - `status` (text) - 'pending', 'in_review', 'resolved'

    - `imss_confronta_detalle` - Per-worker comparison detail
      - `id` (uuid, primary key)
      - `confronta_id` (uuid, FK)
      - Worker identification and comparison values
      - `tipo_diferencia` (text)
      - `resuelto` (boolean)
      - `resolucion_nota` (text)

    - `sua_archivos` - Generated SUA payment files
      - `id` (uuid, primary key)
      - Period and employer data
      - `archivo_contenido` (text) - Generated file content
      - `linea_captura` (text) - Payment capture line from SIPARE
      - `status` (text) - 'generated', 'uploaded', 'paid'

  2. Modified Tables
    - `imss_movement_batches` - Added columns for file generation and acuse upload

  3. Security
    - RLS enabled on all new tables
    - Policies for authenticated users
    - Indexes on foreign keys and period columns
*/

-- imss_emisiones table
CREATE TABLE IF NOT EXISTS imss_emisiones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL CHECK (tipo IN ('EMA', 'EBA')),
  periodo_mes integer NOT NULL DEFAULT 0,
  periodo_bimestre integer,
  periodo_anio integer NOT NULL,
  registro_patronal text NOT NULL,
  archivo_nombre text NOT NULL,
  total_registros integer NOT NULL DEFAULT 0,
  total_cuotas numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'parsed', 'confronted')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE imss_emisiones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage emisiones"
  ON imss_emisiones FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- imss_emision_detalle table
CREATE TABLE IF NOT EXISTS imss_emision_detalle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emision_id uuid NOT NULL REFERENCES imss_emisiones(id) ON DELETE CASCADE,
  nss text NOT NULL,
  nombre_imss text NOT NULL DEFAULT '',
  sdi_imss numeric(10,2) NOT NULL DEFAULT 0,
  dias_cotizados integer NOT NULL DEFAULT 0,
  cuota_fija numeric(10,2) NOT NULL DEFAULT 0,
  excedente_patron numeric(10,2) NOT NULL DEFAULT 0,
  excedente_obrero numeric(10,2) NOT NULL DEFAULT 0,
  prestaciones_dinero_patron numeric(10,2) NOT NULL DEFAULT 0,
  prestaciones_dinero_obrero numeric(10,2) NOT NULL DEFAULT 0,
  gastos_medicos_patron numeric(10,2) NOT NULL DEFAULT 0,
  gastos_medicos_obrero numeric(10,2) NOT NULL DEFAULT 0,
  riesgo_trabajo numeric(10,2) NOT NULL DEFAULT 0,
  invalidez_vida_patron numeric(10,2) NOT NULL DEFAULT 0,
  invalidez_vida_obrero numeric(10,2) NOT NULL DEFAULT 0,
  guarderia numeric(10,2) NOT NULL DEFAULT 0,
  retiro numeric(10,2) NOT NULL DEFAULT 0,
  cesantia_vejez_patron numeric(10,2) NOT NULL DEFAULT 0,
  cesantia_vejez_obrero numeric(10,2) NOT NULL DEFAULT 0,
  infonavit numeric(10,2) NOT NULL DEFAULT 0,
  total_patron numeric(12,2) NOT NULL DEFAULT 0,
  total_obrero numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0
);

ALTER TABLE imss_emision_detalle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage emision detalle"
  ON imss_emision_detalle FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_imss_emision_detalle_emision_id ON imss_emision_detalle(emision_id);
CREATE INDEX IF NOT EXISTS idx_imss_emision_detalle_nss ON imss_emision_detalle(nss);

-- imss_confrontas table
CREATE TABLE IF NOT EXISTS imss_confrontas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emision_id uuid NOT NULL REFERENCES imss_emisiones(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('EMA', 'EBA')),
  periodo_mes integer NOT NULL DEFAULT 0,
  periodo_bimestre integer,
  periodo_anio integer NOT NULL,
  registro_patronal text NOT NULL,
  total_trabajadores integer NOT NULL DEFAULT 0,
  total_con_diferencia integer NOT NULL DEFAULT 0,
  total_sistema numeric(12,2) NOT NULL DEFAULT 0,
  total_imss numeric(12,2) NOT NULL DEFAULT 0,
  diferencia_total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'resolved')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE imss_confrontas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage confrontas"
  ON imss_confrontas FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_imss_confrontas_emision_id ON imss_confrontas(emision_id);
CREATE INDEX IF NOT EXISTS idx_imss_confrontas_periodo ON imss_confrontas(periodo_anio, periodo_mes);

-- imss_confronta_detalle table
CREATE TABLE IF NOT EXISTS imss_confronta_detalle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  confronta_id uuid NOT NULL REFERENCES imss_confrontas(id) ON DELETE CASCADE,
  nss text NOT NULL,
  nombre_imss text NOT NULL DEFAULT '',
  nombre_sistema text,
  employee_id uuid,
  sdi_sistema numeric(10,2) NOT NULL DEFAULT 0,
  sdi_imss numeric(10,2) NOT NULL DEFAULT 0,
  dias_sistema integer NOT NULL DEFAULT 0,
  dias_imss integer NOT NULL DEFAULT 0,
  cuota_sistema numeric(12,2) NOT NULL DEFAULT 0,
  cuota_imss numeric(12,2) NOT NULL DEFAULT 0,
  diferencia numeric(12,2) NOT NULL DEFAULT 0,
  tipo_diferencia text NOT NULL DEFAULT 'ok' CHECK (tipo_diferencia IN ('ok', 'sdi', 'dias', 'cuota', 'no_encontrado')),
  resuelto boolean NOT NULL DEFAULT false,
  resolucion_nota text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE imss_confronta_detalle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage confronta detalle"
  ON imss_confronta_detalle FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_imss_confronta_detalle_confronta_id ON imss_confronta_detalle(confronta_id);
CREATE INDEX IF NOT EXISTS idx_imss_confronta_detalle_nss ON imss_confronta_detalle(nss);

-- sua_archivos table
CREATE TABLE IF NOT EXISTS sua_archivos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periodo_bimestre integer NOT NULL,
  periodo_anio integer NOT NULL,
  registro_patronal text NOT NULL,
  total_empleados integer NOT NULL DEFAULT 0,
  monto_total numeric(12,2) NOT NULL DEFAULT 0,
  archivo_contenido text NOT NULL DEFAULT '',
  linea_captura text,
  linea_captura_fecha_limite text,
  monto_linea_captura numeric(12,2),
  status text NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'uploaded', 'paid')),
  paid_at timestamptz,
  payment_reference text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sua_archivos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage sua archivos"
  ON sua_archivos FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_sua_archivos_periodo ON sua_archivos(periodo_anio, periodo_bimestre);

-- Add columns to imss_movement_batches for file generation and acuse upload
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'imss_movement_batches' AND column_name = 'archivo_txt_generado'
  ) THEN
    ALTER TABLE imss_movement_batches ADD COLUMN archivo_txt_generado text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'imss_movement_batches' AND column_name = 'archivo_acuse_raw'
  ) THEN
    ALTER TABLE imss_movement_batches ADD COLUMN archivo_acuse_raw text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'imss_movement_batches' AND column_name = 'fecha_acuse_upload'
  ) THEN
    ALTER TABLE imss_movement_batches ADD COLUMN fecha_acuse_upload timestamptz;
  END IF;
END $$;
