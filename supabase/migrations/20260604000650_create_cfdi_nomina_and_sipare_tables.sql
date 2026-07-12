/*
  # Create CFDI Nomina and SIPARE Reconciliation Tables

  1. New Tables
    - `payroll_cfdis`
      - Stores generated CFDI Nomina records
      - Links to payroll_calculations and employees
      - Tracks UUID, stamp date, XML content, cancellation status
    - `sipare_reconciliations`
      - SIPARE payment line tracking and reconciliation
      - Stores capture lines, amounts, period references
      - Compares IMSS calculated vs. actual payment amounts

  2. Security
    - RLS enabled on all tables
    - Restricted to authenticated users
*/

-- Payroll CFDIs table (CFDI Nomina records)
CREATE TABLE IF NOT EXISTS payroll_cfdis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid REFERENCES payroll_periods(id) ON DELETE SET NULL,
  calculation_id uuid REFERENCES payroll_calculations(id) ON DELETE SET NULL,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  -- CFDI identification
  facturama_cfdi_id text,
  cfdi_uuid text,
  cfdi_serie text,
  cfdi_folio text,
  cfdi_date timestamptz,
  -- Financial totals
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  descuento numeric(14,2) DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  -- Nomina complement data
  tipo_nomina text NOT NULL DEFAULT 'O',
  fecha_pago date NOT NULL,
  fecha_inicial_pago date NOT NULL,
  fecha_final_pago date NOT NULL,
  num_dias_pagados numeric(5,2) NOT NULL DEFAULT 30,
  total_percepciones numeric(14,2) DEFAULT 0,
  total_deducciones numeric(14,2) DEFAULT 0,
  total_otros_pagos numeric(14,2) DEFAULT 0,
  -- Status
  status text NOT NULL DEFAULT 'pending',
  cancellation_status text,
  cancellation_date timestamptz,
  cancellation_motive text,
  -- Storage
  xml_content text,
  pdf_url text,
  -- Metadata
  error_message text,
  stamped_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_cfdis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payroll cfdis"
  ON payroll_cfdis
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert payroll cfdis"
  ON payroll_cfdis
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update payroll cfdis"
  ON payroll_cfdis
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete payroll cfdis"
  ON payroll_cfdis
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- SIPARE Reconciliations table
CREATE TABLE IF NOT EXISTS sipare_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periodo_bimestre integer NOT NULL,
  periodo_anio integer NOT NULL,
  registro_patronal text NOT NULL,
  -- Capture line data (linea de captura)
  linea_captura text,
  linea_captura_fecha_limite date,
  -- Amounts
  monto_imss_calculado numeric(14,2) DEFAULT 0,
  monto_rcv_calculado numeric(14,2) DEFAULT 0,
  monto_infonavit_calculado numeric(14,2) DEFAULT 0,
  monto_total_calculado numeric(14,2) DEFAULT 0,
  monto_sipare numeric(14,2),
  monto_recargos numeric(14,2) DEFAULT 0,
  monto_actualizacion numeric(14,2) DEFAULT 0,
  monto_total_pagar numeric(14,2),
  -- Reconciliation
  diferencia numeric(14,2),
  reconciled boolean DEFAULT false,
  reconciliation_notes text,
  -- SUA file
  sua_file_content text,
  sua_file_generated_at timestamptz,
  -- PDF upload
  sipare_pdf_url text,
  -- Status
  status text NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  payment_reference text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sipare_reconciliations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sipare reconciliations"
  ON sipare_reconciliations
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert sipare reconciliations"
  ON sipare_reconciliations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update sipare reconciliations"
  ON sipare_reconciliations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete sipare reconciliations"
  ON sipare_reconciliations
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payroll_cfdis_period ON payroll_cfdis(period_id);
CREATE INDEX IF NOT EXISTS idx_payroll_cfdis_employee ON payroll_cfdis(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_cfdis_uuid ON payroll_cfdis(cfdi_uuid);
CREATE INDEX IF NOT EXISTS idx_payroll_cfdis_status ON payroll_cfdis(status);
CREATE INDEX IF NOT EXISTS idx_sipare_periodo ON sipare_reconciliations(periodo_anio, periodo_bimestre);
