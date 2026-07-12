/*
  # Create bank accounts table

  1. New Tables
    - `bank_accounts`
      - `id` (uuid, primary key)
      - `account_id` (text, unique, auto-generated)
      - `account_name` (text, required)
      - `account_description` (text, required)
      - `account_balance` (numeric, default 0)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `bank_accounts` table
    - Add policy for authenticated users to manage all bank accounts

  3. Triggers
    - Add trigger to automatically update `updated_at` timestamp
*/

CREATE TABLE IF NOT EXISTS bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id text UNIQUE NOT NULL,
  account_name text NOT NULL,
  account_description text NOT NULL DEFAULT '',
  account_balance numeric(15,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage bank accounts"
  ON bank_accounts
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS bank_accounts_account_id_idx ON bank_accounts(account_id);
CREATE INDEX IF NOT EXISTS bank_accounts_created_at_idx ON bank_accounts(created_at);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_bank_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_bank_accounts_updated_at();