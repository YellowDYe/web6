/*
  # Add country code support to customers table

  1. Schema Changes
    - Add `country_code` column to customers table
    - Set default value to '+52' for Mexico
    - Update existing records to use Mexico as default

  2. Data Migration
    - Set all existing customers to Mexico (+52) country code
    - Clean up any existing phone numbers that might contain country codes

  3. Indexes
    - Add index on country_code for efficient filtering
*/

-- Add country_code column to customers table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'country_code'
  ) THEN
    ALTER TABLE customers ADD COLUMN country_code VARCHAR(5) DEFAULT '+52' NOT NULL;
  END IF;
END $$;

-- Update existing records to have Mexico as default country code
UPDATE customers 
SET country_code = '+52' 
WHERE country_code IS NULL OR country_code = '';

-- Clean up existing phone numbers that might contain country codes
-- Remove common country code prefixes from existing phone numbers
UPDATE customers 
SET customer_phone = CASE
  -- Remove +52 prefix (Mexico)
  WHEN customer_phone LIKE '+52%' THEN LTRIM(SUBSTRING(customer_phone FROM 4), ' -')
  -- Remove +521 prefix (Mexico mobile)
  WHEN customer_phone LIKE '+521%' THEN LTRIM(SUBSTRING(customer_phone FROM 5), ' -')
  -- Remove +1 prefix (US/Canada)
  WHEN customer_phone LIKE '+1%' THEN LTRIM(SUBSTRING(customer_phone FROM 3), ' -')
  -- Remove other common prefixes
  WHEN customer_phone LIKE '+34%' THEN LTRIM(SUBSTRING(customer_phone FROM 4), ' -')
  WHEN customer_phone LIKE '+57%' THEN LTRIM(SUBSTRING(customer_phone FROM 4), ' -')
  WHEN customer_phone LIKE '+54%' THEN LTRIM(SUBSTRING(customer_phone FROM 4), ' -')
  -- Keep original if no country code detected
  ELSE customer_phone
END
WHERE customer_phone IS NOT NULL AND customer_phone != '';

-- Add index on country_code for efficient filtering
CREATE INDEX IF NOT EXISTS customers_country_code_idx ON customers(country_code);

-- Add comment to document the change
COMMENT ON COLUMN customers.country_code IS 'International country calling code (e.g., +52, +1, +34)';