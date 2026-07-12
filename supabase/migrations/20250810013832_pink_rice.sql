/*
  # Add delivery option price column to invoices table

  1. Schema Changes
    - Add `delivery_option_price` column to `invoices` table
    - Column stores the base delivery price (minus IVA)
    - Default value of 0 for existing records
    - Non-nullable with default value

  2. Data Migration
    - Existing invoices will have delivery_option_price set to 0
    - New invoices will store the actual delivery base price
*/

-- Add delivery_option_price column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'delivery_option_price'
  ) THEN
    ALTER TABLE invoices ADD COLUMN delivery_option_price numeric(10,2) DEFAULT 0 NOT NULL;
  END IF;
END $$;