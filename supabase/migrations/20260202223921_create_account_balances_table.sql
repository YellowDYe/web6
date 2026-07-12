/*
  # Create Account Balances Table for Stable Balance Tracking

  1. New Tables
    - `account_balances`
      - `account_id` (text, primary key) - References bank_accounts
      - `current_balance` (numeric) - The actual current balance
      - `last_movement_id` (uuid) - ID of the last movement processed
      - `last_movement_date` (timestamptz) - Date of the last movement processed
      - `last_movement_table` (text) - Which table (invoices/expenses/incomes)
      - `updated_at` (timestamptz) - Last update timestamp
      - `version` (bigint) - Optimistic locking version number

  2. Security
    - Enable RLS on `account_balances` table
    - Add policies for authenticated users to read and update

  3. Purpose
    - Replace complex chronological balance recalculation with simple balance tracking
    - Handle backdated movements correctly by just adjusting current balance
    - Provide stable, predictable balance management
*/

-- Create account_balances table
CREATE TABLE IF NOT EXISTS account_balances (
  account_id text PRIMARY KEY,
  current_balance numeric(15,2) NOT NULL DEFAULT 0,
  last_movement_id uuid,
  last_movement_date timestamptz,
  last_movement_table text,
  updated_at timestamptz DEFAULT now(),
  version bigint NOT NULL DEFAULT 1,
  CONSTRAINT fk_account
    FOREIGN KEY (account_id)
    REFERENCES bank_accounts(account_id)
    ON DELETE CASCADE
);

-- Enable Row Level Security
ALTER TABLE account_balances ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all balances
CREATE POLICY "Users can view all balances"
  ON account_balances
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can insert balances
CREATE POLICY "Users can insert balances"
  ON account_balances
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Authenticated users can update balances
CREATE POLICY "Users can update balances"
  ON account_balances
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_account_balances_updated_at
  ON account_balances(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_account_balances_last_movement_date
  ON account_balances(last_movement_date DESC);

-- Create trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_account_balances_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  NEW.version = OLD.version + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_account_balances_updated_at
  BEFORE UPDATE ON account_balances
  FOR EACH ROW
  EXECUTE FUNCTION update_account_balances_updated_at();

-- Add helpful comment
COMMENT ON TABLE account_balances IS
  'Stores the current balance for each bank account. This is the single source of truth for account balances. Backdated movements simply adjust the current balance without complex recalculation.';

COMMENT ON COLUMN account_balances.current_balance IS
  'The actual current balance of the account. Updated atomically with each movement.';

COMMENT ON COLUMN account_balances.version IS
  'Optimistic locking version number. Incremented on each update to detect concurrent modifications.';
