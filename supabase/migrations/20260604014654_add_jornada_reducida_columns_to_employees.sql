/*
  # Add jornada reducida columns to employees

  1. Modified Tables
    - `employees`
      - `horas_jornada` (integer, default 8) - hours worked per day
      - `dias_jornada_semana` (integer, default 6) - days worked per week
  
  2. Notes
    - Standard full jornada diurna = 8 hrs/day, 6 days/week (48 hrs total)
    - "Jornada Reducida" employees specify fewer hours/days
    - Defaults preserve existing behavior for all current employees
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'horas_jornada'
  ) THEN
    ALTER TABLE employees ADD COLUMN horas_jornada integer NOT NULL DEFAULT 8;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'dias_jornada_semana'
  ) THEN
    ALTER TABLE employees ADD COLUMN dias_jornada_semana integer NOT NULL DEFAULT 6;
  END IF;
END $$;
