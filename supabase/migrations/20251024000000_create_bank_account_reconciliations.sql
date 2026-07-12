/*
  # Create Bank Account Reconciliations Table

  1. New Tables
    - `bank_account_reconciliations`
      - `id` (uuid, primary key) - Unique identifier for each reconciliation
      - `bank_account_id` (text, foreign key) - Reference to the bank account being reconciled
      - `previous_balance` (numeric) - The calculated balance before reconciliation
      - `new_balance` (numeric) - The manually set balance after reconciliation
      - `balance_difference` (numeric) - Calculated difference (new - previous)
      - `reconciliation_date` (timestamptz) - Date/time when reconciliation was performed
      - `notes` (text, optional) - Optional notes or comments about the reconciliation
      - `created_by` (uuid) - User who performed the reconciliation
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Security
    - Enable RLS on `bank_account_reconciliations` table
    - Add policies for authenticated users to:
      - View all reconciliations (SELECT)
      - Create new reconciliations (INSERT)
      - Update their own reconciliations within 24 hours (UPDATE)

  3. Indexes
    - Index on bank_account_id for fast lookups
    - Index on reconciliation_date for historical queries
    - Index on created_by for audit trails

  4. Triggers
    - Automatically update updated_at timestamp
    - Automatically calculate balance_difference
*/

-- Create bank_account_reconciliations table
CREATE TABLE IF NOT EXISTS bank_account_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id text NOT NULL,
  previous_balance numeric(15,2) NOT NULL DEFAULT 0,
  new_balance numeric(15,2) NOT NULL DEFAULT 0,
  balance_difference numeric(15,2) GENERATED ALWAYS AS (new_balance - previous_balance) STORED,
  reconciliation_date timestamptz NOT NULL DEFAULT now(),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT fk_bank_account
    FOREIGN KEY (bank_account_id)
    REFERENCES bank_accounts(account_id)
    ON DELETE CASCADE
);

-- Enable Row Level Security
ALTER TABLE bank_account_reconciliations ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all reconciliations
CREATE POLICY "Users can view all reconciliations"
  ON bank_account_reconciliations
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can create reconciliations
CREATE POLICY "Users can create reconciliations"
  ON bank_account_reconciliations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Policy: Users can update their own reconciliations within 24 hours
CREATE POLICY "Users can update own recent reconciliations"
  ON bank_account_reconciliations
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by AND
    created_at > now() - interval '24 hours'
  )
  WITH CHECK (
    auth.uid() = created_by AND
    created_at > now() - interval '24 hours'
  );

-- Policy: Authenticated users cannot delete reconciliations (audit trail)
-- No DELETE policy - reconciliations should be permanent for audit purposes

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_reconciliations_bank_account
  ON bank_account_reconciliations(bank_account_id);

CREATE INDEX IF NOT EXISTS idx_reconciliations_date
  ON bank_account_reconciliations(reconciliation_date DESC);

CREATE INDEX IF NOT EXISTS idx_reconciliations_created_by
  ON bank_account_reconciliations(created_by);

CREATE INDEX IF NOT EXISTS idx_reconciliations_created_at
  ON bank_account_reconciliations(created_at DESC);

-- Create trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_bank_account_reconciliations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_bank_account_reconciliations_updated_at
  BEFORE UPDATE ON bank_account_reconciliations
  FOR EACH ROW
  EXECUTE FUNCTION update_bank_account_reconciliations_updated_at();

-- Add helpful comment
COMMENT ON TABLE bank_account_reconciliations IS
  'Tracks all manual balance reconciliations for bank accounts. Maintains a complete audit trail of balance adjustments.';

COMMENT ON COLUMN bank_account_reconciliations.balance_difference IS
  'Automatically calculated as new_balance - previous_balance. Positive means balance increased, negative means decreased.';
