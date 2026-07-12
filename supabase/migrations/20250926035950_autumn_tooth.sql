/*
  # Add updated_at column to bank_account_movements table

  1. Schema Changes
    - Add `updated_at` column to `bank_account_movements` table
    - Set default value to `now()`
    - Add trigger to automatically update the timestamp on record updates

  2. Trigger Setup
    - Create trigger function if it doesn't exist
    - Add trigger to update `updated_at` on every UPDATE operation
*/

-- Add updated_at column to bank_account_movements table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bank_account_movements' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE bank_account_movements ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Create or replace the trigger function for updating updated_at
CREATE OR REPLACE FUNCTION update_bank_account_movements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for bank_account_movements if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_bank_account_movements_updated_at'
  ) THEN
    CREATE TRIGGER update_bank_account_movements_updated_at
      BEFORE UPDATE ON bank_account_movements
      FOR EACH ROW
      EXECUTE FUNCTION update_bank_account_movements_updated_at();
  END IF;
END $$;