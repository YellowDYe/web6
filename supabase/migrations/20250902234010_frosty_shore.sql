/*
  # Create employees table

  1. New Tables
    - `employees`
      - `id` (uuid, primary key)
      - `employee_id` (text, unique, auto-generated)
      - `puesto` (text, job position)
      - `numero_empleado` (integer, employee number)
      - `nombre` (text, full name)
      - `rfc` (text, tax ID)
      - `curp` (text, unique population registry code)
      - `email` (text, email address)
      - `codigo_postal` (text, postal code)
      - `colonia` (text, neighborhood)
      - `delegacion` (text, municipality)
      - `estado` (text, state)
      - `sueldo_bruto` (numeric, gross salary)
      - `isr` (numeric, income tax)
      - `otras_retenciones` (numeric, other deductions)
      - `sueldo_neto` (numeric, net salary)
      - `banco` (text, bank name)
      - `clabe_interbancaria` (text, interbank code)
      - `is_active` (boolean, active status)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `employees` table
    - Add policy for authenticated users to manage employees

  3. Indexes
    - Index on employee_id for fast lookups
    - Index on email for search functionality
    - Index on numero_empleado for sorting
    - Index on created_at for chronological ordering
*/

CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id text UNIQUE NOT NULL,
  puesto text NOT NULL DEFAULT '',
  numero_empleado integer NOT NULL DEFAULT 0,
  nombre text NOT NULL DEFAULT '',
  rfc text NOT NULL DEFAULT '',
  curp text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  codigo_postal text NOT NULL DEFAULT '',
  colonia text NOT NULL DEFAULT '',
  delegacion text NOT NULL DEFAULT '',
  estado text NOT NULL DEFAULT '',
  sueldo_bruto numeric(10,2) NOT NULL DEFAULT 0,
  isr numeric(10,2) NOT NULL DEFAULT 0,
  otras_retenciones numeric(10,2) NOT NULL DEFAULT 0,
  sueldo_neto numeric(10,2) NOT NULL DEFAULT 0,
  banco text NOT NULL DEFAULT '',
  clabe_interbancaria text NOT NULL DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to manage employees
CREATE POLICY "Users can manage employees"
  ON employees
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS employees_employee_id_idx ON employees(employee_id);
CREATE INDEX IF NOT EXISTS employees_email_idx ON employees(email);
CREATE INDEX IF NOT EXISTS employees_numero_empleado_idx ON employees(numero_empleado);
CREATE INDEX IF NOT EXISTS employees_created_at_idx ON employees(created_at);
CREATE INDEX IF NOT EXISTS employees_nombre_idx ON employees(nombre);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_employees_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON employees
  FOR EACH ROW
  EXECUTE FUNCTION update_employees_updated_at();