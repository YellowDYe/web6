/*
  # Create expense concepts table

  1. New Tables
    - `expense_concepts`
      - `id` (uuid, primary key)
      - `expense_concept_id` (text, unique, auto-generated)
      - `expense_concept_name` (text, required)
      - `expense_concept_description` (text, required)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `expense_concepts` table
    - Add policy for authenticated users to manage expense concepts

  3. Triggers
    - Add trigger to automatically update `updated_at` timestamp
*/

-- Create expense concepts table
CREATE TABLE IF NOT EXISTS expense_concepts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_concept_id text UNIQUE NOT NULL,
  expense_concept_name text NOT NULL,
  expense_concept_description text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE expense_concepts ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to manage expense concepts
CREATE POLICY "Users can manage expense concepts"
  ON expense_concepts
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS expense_concepts_expense_concept_id_idx ON expense_concepts(expense_concept_id);
CREATE INDEX IF NOT EXISTS expense_concepts_created_at_idx ON expense_concepts(created_at);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_expense_concepts_updated_at
  BEFORE UPDATE ON expense_concepts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();