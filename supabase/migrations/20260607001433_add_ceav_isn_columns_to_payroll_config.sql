/*
  # Add CEAV patron and ISN columns to payroll_config

  1. New Columns
    - `ceav_patron_porcentaje` (numeric, default 4.241) - Progressive CEAV employer rate (2020 pension reform)
    - `isn_porcentaje` (numeric, default 3.0) - Impuesto Sobre Nomina rate (varies by state)

  2. Notes
    - CEAV rate is progressive per 2020 reform, increasing annually until 2030
    - ISN varies by entidad federativa (2% - 5%)
    - Default CEAV 4.241% corresponds to 2026 rate for 1-4 UMA salary band
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_config' AND column_name = 'ceav_patron_porcentaje'
  ) THEN
    ALTER TABLE payroll_config ADD COLUMN ceav_patron_porcentaje numeric(6,3) NOT NULL DEFAULT 4.241;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_config' AND column_name = 'isn_porcentaje'
  ) THEN
    ALTER TABLE payroll_config ADD COLUMN isn_porcentaje numeric(5,2) NOT NULL DEFAULT 3.0;
  END IF;
END $$;
