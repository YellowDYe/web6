/*
  # Create IMSS Period and Calculation Tables

  1. New Tables
    - `imss_periods`: Monthly/bimonthly IMSS calculation periods with status tracking
    - `imss_period_calculations`: Per-employee IMSS contribution breakdown per period

  2. Security
    - RLS enabled on both tables
    - Access restricted to authenticated users
*/

-- IMSS Periods table
CREATE TABLE IF NOT EXISTS imss_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_type text NOT NULL DEFAULT 'mensual',
  period_number integer NOT NULL,
  period_year integer NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'open',
  total_employees integer DEFAULT 0,
  total_amount numeric(14,2) DEFAULT 0,
  -- Snapshot of config at calculation time
  uma_diario numeric(10,2),
  salario_minimo_diario numeric(10,2),
  prima_riesgo numeric(6,4),
  calculated_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(period_type, period_number, period_year)
);

ALTER TABLE imss_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_imss_periods" ON imss_periods
  FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "insert_imss_periods" ON imss_periods
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "update_imss_periods" ON imss_periods
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "delete_imss_periods" ON imss_periods
  FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- IMSS Period Calculations table (per-employee breakdown)
CREATE TABLE IF NOT EXISTS imss_period_calculations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  imss_period_id uuid NOT NULL REFERENCES imss_periods(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  sdi numeric(12,2) NOT NULL,
  dias_cotizados numeric(6,2) NOT NULL,
  jornada_type text NOT NULL DEFAULT 'Completa',
  dias_semana integer NOT NULL DEFAULT 6,
  horas_jornada integer NOT NULL DEFAULT 8,
  -- EMA contributions
  cuota_fija numeric(10,2) NOT NULL DEFAULT 0,
  eym_excedente numeric(10,2) NOT NULL DEFAULT 0,
  eym_prestaciones numeric(10,2) NOT NULL DEFAULT 0,
  eym_gastos_medicos numeric(10,2) NOT NULL DEFAULT 0,
  iv numeric(10,2) NOT NULL DEFAULT 0,
  rt numeric(10,2) NOT NULL DEFAULT 0,
  guarderia numeric(10,2) NOT NULL DEFAULT 0,
  -- EBA contributions
  retiro numeric(10,2) NOT NULL DEFAULT 0,
  ceav numeric(10,2) NOT NULL DEFAULT 0,
  infonavit numeric(10,2) NOT NULL DEFAULT 0,
  -- Total
  total numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE imss_period_calculations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_imss_period_calculations" ON imss_period_calculations
  FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "insert_imss_period_calculations" ON imss_period_calculations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "update_imss_period_calculations" ON imss_period_calculations
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "delete_imss_period_calculations" ON imss_period_calculations
  FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_imss_period_calculations_period ON imss_period_calculations(imss_period_id);
CREATE INDEX IF NOT EXISTS idx_imss_period_calculations_employee ON imss_period_calculations(employee_id);
CREATE INDEX IF NOT EXISTS idx_imss_periods_year ON imss_periods(period_year, period_number);
