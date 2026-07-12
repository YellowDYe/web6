/*
  # Extend Employees Table for Full Payroll Compliance

  1. Modified Tables
    - `employees`
      - `nss` (text) - Número de Seguridad Social (IMSS)
      - `tipo_contratacion` (text) - Sueldos, Asimilados, Honorarios, etc.
      - `tipo_jornada` (text) - Diurna, Nocturna, Mixta, Reducida, etc.
      - `regimen_fiscal` (text) - SAT fiscal regime code (e.g., 601, 612)
      - `tipo_contrato` (text) - Indeterminado, Determinado, Eventual, etc.
      - `periodicidad_pago` (text) - Semanal, Quincenal, Mensual
      - `departamento` (text) - Department name
      - `fecha_ingreso` (date) - Hire date
      - `fecha_antiguedad` (date) - Seniority date (may differ from hire date)
      - `salario_base_diario` (numeric) - Base daily salary
      - `sdi` (numeric) - Salario Diario Integrado
      - `factor_integracion` (numeric) - Integration factor for SDI calculation
      - `banco_codigo_sat` (text) - SAT bank code (3-digit)
      - `numero_cuenta` (text) - Bank account number
      - `regimen_contratacion_sat` (text) - SAT regime code for Nomina complement (02, 05, 09, etc.)
      - `tipo_regimen_sat` (text) - SAT regime type for Nomina
      - `registro_patronal` (text) - Employer IMSS registration number
      - `riesgo_puesto` (text) - Job risk class (Clase I-V)
      - `entidad_federativa` (text) - State code (2-digit SAT code)
      - `sindicalizado` (boolean) - Union member flag

  2. Notes
    - All new columns are nullable to not break existing data
    - The existing employee table already has basic fields (nombre, rfc, curp, email, etc.)
    - This extends it with full SAT CFDI Nomina and IMSS compliance fields
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'nss') THEN
    ALTER TABLE employees ADD COLUMN nss text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'tipo_contratacion') THEN
    ALTER TABLE employees ADD COLUMN tipo_contratacion text DEFAULT 'Sueldos y Salarios';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'tipo_jornada') THEN
    ALTER TABLE employees ADD COLUMN tipo_jornada text DEFAULT 'Diurna';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'regimen_fiscal') THEN
    ALTER TABLE employees ADD COLUMN regimen_fiscal text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'tipo_contrato') THEN
    ALTER TABLE employees ADD COLUMN tipo_contrato text DEFAULT 'Indeterminado';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'periodicidad_pago') THEN
    ALTER TABLE employees ADD COLUMN periodicidad_pago text DEFAULT 'Mensual';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'departamento') THEN
    ALTER TABLE employees ADD COLUMN departamento text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'fecha_ingreso') THEN
    ALTER TABLE employees ADD COLUMN fecha_ingreso date;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'fecha_antiguedad') THEN
    ALTER TABLE employees ADD COLUMN fecha_antiguedad date;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'salario_base_diario') THEN
    ALTER TABLE employees ADD COLUMN salario_base_diario numeric(12,2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'sdi') THEN
    ALTER TABLE employees ADD COLUMN sdi numeric(12,2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'factor_integracion') THEN
    ALTER TABLE employees ADD COLUMN factor_integracion numeric(8,6) DEFAULT 1.0493;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'banco_codigo_sat') THEN
    ALTER TABLE employees ADD COLUMN banco_codigo_sat text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'numero_cuenta') THEN
    ALTER TABLE employees ADD COLUMN numero_cuenta text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'regimen_contratacion_sat') THEN
    ALTER TABLE employees ADD COLUMN regimen_contratacion_sat text DEFAULT '02';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'tipo_regimen_sat') THEN
    ALTER TABLE employees ADD COLUMN tipo_regimen_sat text DEFAULT '02';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'registro_patronal') THEN
    ALTER TABLE employees ADD COLUMN registro_patronal text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'riesgo_puesto') THEN
    ALTER TABLE employees ADD COLUMN riesgo_puesto text DEFAULT 'Clase II';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'entidad_federativa') THEN
    ALTER TABLE employees ADD COLUMN entidad_federativa text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'sindicalizado') THEN
    ALTER TABLE employees ADD COLUMN sindicalizado boolean DEFAULT false;
  END IF;
END $$;
