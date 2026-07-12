/*
  # Add Payment Date to Incomes for Accounting Tracking
  
  1. Schema Changes
    - Add `payment_date` column to incomes table
    - Type: date (nullable) - allows NULL for unpaid incomes
    - Purpose: Tracks the actual date when an income is received for accounting purposes
    - User editable: Yes - users can modify the payment date as needed
  
  2. Indexes
    - Add index on payment_date for query performance
    - Add composite index on (bank_account_id, payment_date) for accounting queries
  
  3. Comments
    - Document that payment_date is used for accounting calculations
    - Document that it's auto-set when creating income but remains user-editable
    - Note that bank movements view should use payment_date instead of income_date
  
  4. Data Migration
    - Set existing incomes payment_date to their income_date for backward compatibility
*/

-- Add payment_date column to incomes table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'incomes' AND column_name = 'payment_date'
  ) THEN
    ALTER TABLE incomes ADD COLUMN payment_date date;
  END IF;
END $$;

-- Set existing incomes payment_date to their income_date for backward compatibility
UPDATE incomes 
SET payment_date = income_date 
WHERE payment_date IS NULL;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_incomes_payment_date 
ON incomes(payment_date) 
WHERE payment_date IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_incomes_bank_payment_date 
ON incomes(bank_account_id, payment_date) 
WHERE bank_account_id IS NOT NULL AND payment_date IS NOT NULL;

-- Add helpful comment
COMMENT ON COLUMN incomes.payment_date IS 
  'Actual date when the income was received. Auto-set to income_date when creating new income, but user-editable. Used for all accounting calculations. NULL for incomes without payment date.';
