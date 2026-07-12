/*
  # Enhance suppliers table with additional fields

  1. New Columns Added
    - `rfc` (text) - Tax ID for fiscal purposes
    - `postal_code` (text) - Postal code for address
    - `tax_regime` (text) - Tax regime classification
    - `neighborhood` (text) - Neighborhood/colony information

  2. Schema Updates
    - Add new columns with appropriate defaults
    - Maintain existing data integrity
    - Add indexes for performance

  3. Security
    - Maintain existing RLS policies
    - No changes to existing permissions
*/

-- Add new columns to suppliers table
DO $$
BEGIN
  -- Add RFC column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'suppliers' AND column_name = 'rfc'
  ) THEN
    ALTER TABLE suppliers ADD COLUMN rfc text DEFAULT ''::text;
  END IF;

  -- Add postal_code column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'suppliers' AND column_name = 'postal_code'
  ) THEN
    ALTER TABLE suppliers ADD COLUMN postal_code text DEFAULT ''::text;
  END IF;

  -- Add tax_regime column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'suppliers' AND column_name = 'tax_regime'
  ) THEN
    ALTER TABLE suppliers ADD COLUMN tax_regime text DEFAULT ''::text;
  END IF;

  -- Add neighborhood column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'suppliers' AND column_name = 'neighborhood'
  ) THEN
    ALTER TABLE suppliers ADD COLUMN neighborhood text DEFAULT ''::text;
  END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS suppliers_rfc_idx ON suppliers(rfc);
CREATE INDEX IF NOT EXISTS suppliers_postal_code_idx ON suppliers(postal_code);
CREATE INDEX IF NOT EXISTS suppliers_neighborhood_idx ON suppliers(neighborhood);