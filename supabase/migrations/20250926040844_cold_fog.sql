/*
  # Add updated_at column to bank_account_movements table

  1. Schema Changes
    - Add `updated_at` column to `bank_account_movements` table with default timestamp
    - Create trigger function to automatically update the timestamp on record updates
    - Add trigger to the table that fires before each UPDATE operation

  2. Security
    - No RLS changes needed as this table inherits existing policies

  3. Notes
    - The updated_at column will be automatically maintained by the trigger
    - Existing records will get the current timestamp as default value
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

-- Create trigger function for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_bank_account_movements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at on record updates
DROP TRIGGER IF EXISTS update_bank_account_movements_updated_at ON bank_account_movements;
CREATE TRIGGER update_bank_account_movements_updated_at
  BEFORE UPDATE ON bank_account_movements
  FOR EACH ROW
  EXECUTE FUNCTION update_bank_account_movements_updated_at();