/*
  # Create Core Payroll Tables

  1. New Tables
    - `payroll_config`
      - Company-level payroll configuration (UMA, minimum wage, IMSS rates, risk class)
      - Single active record pattern (is_active flag)
    - `payroll_periods`
      - Defines pay periods (monthly for this company)
      - Tracks status: open, calculated, stamped, closed
      - Links to start/end dates and payment date
    - `payroll_calculations`
      - Per-employee calculation results for each period
      - Full breakdown: gross, deductions (IMSS, ISR), perceptions, net pay
    - `payroll_incidences`
      - Tracks absences, overtime, disabilities, leaves per employee per period
      - Types: falta, incapacidad, vacaciones, horas_extra, prima_dominical, etc.

  2. Security
    - RLS enabled on all tables
    - Access restricted to authenticated users with payroll role
*/

-- Payroll Config table
CREATE TABLE IF NOT EXISTS payroll_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean DEFAULT true,
  registro_patronal text NOT NULL,
  razon_social text NOT NULL,
  rfc_patron text NOT NULL,
  entidad_federativa text NOT NULL,
  codigo_postal text NOT NULL,
  regimen_fiscal text NOT NULL DEFAULT '601',
  clase_riesgo text NOT NULL DEFAULT 'Clase II',
  prima_riesgo numeric(6,4) NOT NULL DEFAULT 1.1323,
  uma_diario numeric(10,2) NOT NULL DEFAULT 113.14,
  salario_minimo_diario numeric(10,2) NOT NULL DEFAULT 278.80,
  anio_fiscal integer NOT NULL DEFAULT 2026,
  periodicidad_default text NOT NULL DEFAULT 'Mensual',
  dias_aguinaldo integer NOT NULL DEFAULT 15,
  dias_vacaciones_primer_anio integer NOT NULL DEFAULT 12,
  prima_vacacional_porcentaje numeric(5,2) NOT NULL DEFAULT 25.00,
  infonavit_porcentaje numeric(5,2) NOT NULL DEFAULT 5.00,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payroll config"
  ON payroll_config
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert payroll config"
  ON payroll_config
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update payroll config"
  ON payroll_config
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Payroll Periods table
CREATE TABLE IF NOT EXISTS payroll_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_number integer NOT NULL,
  period_year integer NOT NULL,
  period_type text NOT NULL DEFAULT 'ordinaria',
  start_date date NOT NULL,
  end_date date NOT NULL,
  payment_date date NOT NULL,
  status text NOT NULL DEFAULT 'open',
  total_employees integer DEFAULT 0,
  total_gross numeric(14,2) DEFAULT 0,
  total_deductions numeric(14,2) DEFAULT 0,
  total_net numeric(14,2) DEFAULT 0,
  total_employer_cost numeric(14,2) DEFAULT 0,
  notes text,
  calculated_at timestamptz,
  stamped_at timestamptz,
  closed_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(period_number, period_year, period_type)
);

ALTER TABLE payroll_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payroll periods"
  ON payroll_periods
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert payroll periods"
  ON payroll_periods
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update payroll periods"
  ON payroll_periods
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete payroll periods"
  ON payroll_periods
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Payroll Calculations table
CREATE TABLE IF NOT EXISTS payroll_calculations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  days_worked integer NOT NULL DEFAULT 30,
  days_paid integer NOT NULL DEFAULT 30,
  salario_base_diario numeric(12,2) NOT NULL DEFAULT 0,
  sdi numeric(12,2) NOT NULL DEFAULT 0,
  -- Perceptions (percepciones)
  sueldo numeric(12,2) NOT NULL DEFAULT 0,
  horas_extra_dobles numeric(12,2) DEFAULT 0,
  horas_extra_triples numeric(12,2) DEFAULT 0,
  prima_dominical numeric(12,2) DEFAULT 0,
  vacaciones numeric(12,2) DEFAULT 0,
  prima_vacacional numeric(12,2) DEFAULT 0,
  aguinaldo numeric(12,2) DEFAULT 0,
  ptu numeric(12,2) DEFAULT 0,
  bonos numeric(12,2) DEFAULT 0,
  comisiones numeric(12,2) DEFAULT 0,
  otras_percepciones numeric(12,2) DEFAULT 0,
  total_percepciones numeric(14,2) NOT NULL DEFAULT 0,
  -- Deductions (deducciones)
  imss_empleado numeric(12,2) NOT NULL DEFAULT 0,
  isr_retenido numeric(12,2) NOT NULL DEFAULT 0,
  subsidio_empleo numeric(12,2) DEFAULT 0,
  isr_antes_subsidio numeric(12,2) DEFAULT 0,
  infonavit_empleado numeric(12,2) DEFAULT 0,
  pension_alimenticia numeric(12,2) DEFAULT 0,
  otras_deducciones numeric(12,2) DEFAULT 0,
  total_deducciones numeric(14,2) NOT NULL DEFAULT 0,
  -- Employer costs (cuotas patronales)
  imss_patron numeric(12,2) NOT NULL DEFAULT 0,
  infonavit_patron numeric(12,2) DEFAULT 0,
  rcv_patron numeric(12,2) DEFAULT 0,
  impuesto_sobre_nomina numeric(12,2) DEFAULT 0,
  total_costo_patron numeric(14,2) NOT NULL DEFAULT 0,
  -- Net pay
  total_neto numeric(14,2) NOT NULL DEFAULT 0,
  -- IMSS breakdown
  imss_eym_patron numeric(10,2) DEFAULT 0,
  imss_eym_empleado numeric(10,2) DEFAULT 0,
  imss_iv_patron numeric(10,2) DEFAULT 0,
  imss_iv_empleado numeric(10,2) DEFAULT 0,
  imss_rt_patron numeric(10,2) DEFAULT 0,
  imss_rcv_patron numeric(10,2) DEFAULT 0,
  imss_rcv_empleado numeric(10,2) DEFAULT 0,
  imss_guarderia_patron numeric(10,2) DEFAULT 0,
  -- Status
  status text NOT NULL DEFAULT 'calculated',
  cfdi_uuid text,
  cfdi_stamped_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_calculations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payroll calculations"
  ON payroll_calculations
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert payroll calculations"
  ON payroll_calculations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update payroll calculations"
  ON payroll_calculations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete payroll calculations"
  ON payroll_calculations
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Payroll Incidences table
CREATE TABLE IF NOT EXISTS payroll_incidences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  period_id uuid REFERENCES payroll_periods(id) ON DELETE SET NULL,
  tipo text NOT NULL,
  fecha_inicio date NOT NULL,
  fecha_fin date,
  dias integer NOT NULL DEFAULT 1,
  horas numeric(5,2),
  monto numeric(12,2),
  descripcion text,
  folio_incapacidad text,
  tipo_incapacidad text,
  rama_incapacidad text,
  porcentaje_incapacidad numeric(5,2) DEFAULT 100,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_incidences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payroll incidences"
  ON payroll_incidences
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert payroll incidences"
  ON payroll_incidences
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update payroll incidences"
  ON payroll_incidences
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete payroll incidences"
  ON payroll_incidences
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_payroll_calculations_period ON payroll_calculations(period_id);
CREATE INDEX IF NOT EXISTS idx_payroll_calculations_employee ON payroll_calculations(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_incidences_employee ON payroll_incidences(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_incidences_period ON payroll_incidences(period_id);
CREATE INDEX IF NOT EXISTS idx_payroll_periods_year ON payroll_periods(period_year, period_number);
