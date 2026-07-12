/*
  # Add Exchange Rate to Gmail Invoice Rules

  1. Modified Tables
    - `gmail_invoice_rules`
      - `exchange_rate` (numeric, nullable) - Fixed exchange rate to convert foreign currency to MXN
      - When set on a classify rule, amounts extracted from matching emails will be multiplied by this rate

  2. Notes
    - Only USD to MXN conversion is supported
    - If exchange_rate is NULL, no conversion is applied (assumes MXN)
    - The rate can be overridden manually in the approval form
    - Original amounts are preserved in extracted_data JSONB for audit
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'gmail_invoice_rules' AND column_name = 'exchange_rate'
  ) THEN
    ALTER TABLE gmail_invoice_rules ADD COLUMN exchange_rate numeric;
  END IF;
END $$;
