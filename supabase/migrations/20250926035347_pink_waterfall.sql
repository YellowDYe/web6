/*
  # Add bank_account_id column to expenses table

  1. New Columns
    - `bank_account_id` (text) - References bank_accounts.account_id for tracking which bank account was used for the expense

  2. Changes
    - Add foreign key constraint to ensure data integrity
    - Add index for better query performance
    - Column is nullable to allow existing expenses without bank account assignment
*/

-- Add bank_account_id column to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'bank_account_id'
  ) THEN
    ALTER TABLE expenses ADD COLUMN bank_account_id text;
  END IF;
END $$;

-- Add foreign key constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'expenses_bank_account_id_fkey'
  ) THEN
    ALTER TABLE expenses 
    ADD CONSTRAINT expenses_bank_account_id_fkey 
    FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(account_id);
  END IF;
END $$;

-- Add index for better performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'expenses_bank_account_id_idx'
  ) THEN
    CREATE INDEX expenses_bank_account_id_idx ON expenses(bank_account_id);
  END IF;
END $$;