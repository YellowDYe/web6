/*
  # Create expenses table

  1. New Tables
    - `expenses`
      - `id` (uuid, primary key)
      - `expense_id` (text, unique, auto-generated)
      - `expense_name` (text, required)
      - `expense_date` (date, required)
      - `expense_concept_id` (text, foreign key to expense_concepts)
      - `supplier_id` (text, foreign key to suppliers)
      - `expense_total` (numeric, required)
      - `expense_iva` (numeric, required)
      - `expense_invoice` (text, for image URL)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `expenses` table
    - Add policy for authenticated users to manage expenses

  3. Indexes
    - Add indexes for performance optimization
    - Foreign key indexes for expense_concept_id and supplier_id
</*/

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id text UNIQUE NOT NULL,
  expense_name text NOT NULL,
  expense_date date NOT NULL,
  expense_concept_id text,
  supplier_id text,
  expense_total numeric(10,2) NOT NULL DEFAULT 0,
  expense_iva numeric(10,2) NOT NULL DEFAULT 0,
  expense_invoice text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage expenses"
  ON expenses
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS expenses_expense_id_idx ON expenses(expense_id);
CREATE INDEX IF NOT EXISTS expenses_expense_date_idx ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS expenses_expense_concept_id_idx ON expenses(expense_concept_id);
CREATE INDEX IF NOT EXISTS expenses_supplier_id_idx ON expenses(supplier_id);
CREATE INDEX IF NOT EXISTS expenses_created_at_idx ON expenses(created_at);

-- Add foreign key constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'expenses_expense_concept_id_fkey'
  ) THEN
    ALTER TABLE expenses 
    ADD CONSTRAINT expenses_expense_concept_id_fkey 
    FOREIGN KEY (expense_concept_id) REFERENCES expense_concepts(expense_concept_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'expenses_supplier_id_fkey'
  ) THEN
    ALTER TABLE expenses 
    ADD CONSTRAINT expenses_supplier_id_fkey 
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id);
  END IF;
END $$;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_expenses_updated_at'
  ) THEN
    CREATE TRIGGER update_expenses_updated_at
      BEFORE UPDATE ON expenses
      FOR EACH ROW
      EXECUTE FUNCTION update_expenses_updated_at();
  END IF;
END $$;