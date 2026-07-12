/*
  # Create bank_account_movements table

  1. New Tables
    - `bank_account_movements`
      - `id` (uuid, primary key)
      - `movement_id` (text, unique identifier for the movement)
      - `bank_account_id` (text, foreign key to bank_accounts)
      - `date` (date, when the movement occurred)
      - `description` (text, description of the movement)
      - `amount` (numeric, amount of the movement)
      - `type` (text, 'income' or 'expense')
      - `source_type` (text, 'invoice' or 'expense')
      - `source_id` (text, reference to the source record)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `bank_account_movements` table
    - Add policy for authenticated users to manage movements

  3. Indexes
    - Index on bank_account_id for efficient filtering
    - Index on date for date range queries
    - Index on type and source_type for filtering
*/

CREATE TABLE IF NOT EXISTS bank_account_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movement_id text UNIQUE NOT NULL,
  bank_account_id text NOT NULL,
  date date NOT NULL,
  description text NOT NULL DEFAULT '',
  amount numeric(15,2) NOT NULL DEFAULT 0,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  source_type text NOT NULL CHECK (source_type IN ('invoice', 'expense')),
  source_id text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Add foreign key constraint
ALTER TABLE bank_account_movements 
ADD CONSTRAINT bank_account_movements_bank_account_id_fkey 
FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(account_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS bank_account_movements_bank_account_id_idx 
ON bank_account_movements(bank_account_id);

CREATE INDEX IF NOT EXISTS bank_account_movements_date_idx 
ON bank_account_movements(date);

CREATE INDEX IF NOT EXISTS bank_account_movements_type_idx 
ON bank_account_movements(type);

CREATE INDEX IF NOT EXISTS bank_account_movements_source_type_idx 
ON bank_account_movements(source_type);

CREATE INDEX IF NOT EXISTS bank_account_movements_created_at_idx 
ON bank_account_movements(created_at);

-- Enable RLS
ALTER TABLE bank_account_movements ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage bank account movements"
  ON bank_account_movements
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_bank_account_movements_updated_at
  BEFORE UPDATE ON bank_account_movements
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();