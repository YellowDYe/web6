/*
  # Create Incomes Table
  
  1. New Tables
    - `incomes`
      - `id` (uuid, primary key)
      - `income_id` (text, unique) - Sequential ID like IN1, IN2, IN3
      - `income_description` (text) - Description of the income
      - `bank_account_id` (text) - Foreign key to bank_accounts
      - `income_amount` (numeric) - Amount of income
      - `income_date` (date) - Date of income
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp
  
  2. Security
    - Enable RLS on `incomes` table
    - Add policy for authenticated users to read all income records
    - Add policy for authenticated users to insert income records
    - Add policy for authenticated users to update income records
    - Add policy for authenticated users to delete income records
  
  3. Indexes
    - Add index on bank_account_id for faster lookups
    - Add index on income_date for date-based queries
    - Add index on income_id for unique identifier lookups
*/

-- Create incomes table
CREATE TABLE IF NOT EXISTS incomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  income_id text UNIQUE NOT NULL,
  income_description text NOT NULL,
  bank_account_id text NOT NULL,
  income_amount numeric NOT NULL CHECK (income_amount > 0),
  income_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add foreign key constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'incomes_bank_account_id_fkey'
  ) THEN
    ALTER TABLE incomes
    ADD CONSTRAINT incomes_bank_account_id_fkey
    FOREIGN KEY (bank_account_id)
    REFERENCES bank_accounts(account_id)
    ON DELETE RESTRICT;
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_incomes_bank_account_id ON incomes(bank_account_id);
CREATE INDEX IF NOT EXISTS idx_incomes_income_date ON incomes(income_date);
CREATE INDEX IF NOT EXISTS idx_incomes_income_id ON incomes(income_id);

-- Enable RLS
ALTER TABLE incomes ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can read all incomes"
  ON incomes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert incomes"
  ON incomes FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update incomes"
  ON incomes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete incomes"
  ON incomes FOR DELETE
  TO authenticated
  USING (true);