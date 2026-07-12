/*
  # Add bank account reference to invoices table

  1. Changes
    - Add `bank_account_id` column to `invoices` table
    - Add foreign key constraint to `bank_accounts` table
    - Add index for better query performance

  2. Security
    - No RLS changes needed as invoices table already has proper policies
*/

-- Add bank_account_id column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'bank_account_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN bank_account_id text;
  END IF;
END $$;

-- Add foreign key constraint to bank_accounts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'invoices_bank_account_id_fkey'
  ) THEN
    ALTER TABLE invoices 
    ADD CONSTRAINT invoices_bank_account_id_fkey 
    FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(account_id);
  END IF;
END $$;

-- Add index for better query performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'invoices_bank_account_id_idx'
  ) THEN
    CREATE INDEX invoices_bank_account_id_idx ON invoices(bank_account_id);
  END IF;
END $$;