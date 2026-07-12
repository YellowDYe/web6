/*
  # Add Payment Date to Invoices for Accounting Tracking
  
  1. Schema Changes
    - Add `payment_date` column to invoices table
    - Type: date (nullable) - allows NULL for unpaid invoices
    - Purpose: Tracks the actual date when an invoice is paid for accounting purposes
    - User editable: Yes - users can modify the payment date as needed
  
  2. Indexes
    - Add index on payment_date for query performance
    - Add composite index on (bank_account_id, payment_date) for accounting queries
  
  3. Comments
    - Document that payment_date is used for accounting calculations
    - Document that it's auto-set when status changes to paid but remains user-editable
    - Note that balance_after_movement calculations use payment_date instead of invoice_date
*/

-- Add payment_date column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'payment_date'
  ) THEN
    ALTER TABLE invoices ADD COLUMN payment_date date;
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_invoices_payment_date 
ON invoices(payment_date) 
WHERE payment_date IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_bank_payment_date 
ON invoices(bank_account_id, payment_date) 
WHERE bank_account_id IS NOT NULL AND payment_date IS NOT NULL;

-- Add helpful comment
COMMENT ON COLUMN invoices.payment_date IS 
  'Actual date when the invoice was paid. Auto-set to current date when invoice_status changes to paid, but user-editable. Used for all accounting calculations including balance_after_movement. NULL for unpaid invoices.';
