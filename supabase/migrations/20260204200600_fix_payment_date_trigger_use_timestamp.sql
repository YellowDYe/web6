/*
  # Fix Payment Date Trigger to Use Timestamp Instead of Date
  
  ## Problem
  The `set_invoice_payment_date()` trigger function uses `CURRENT_DATE` which only returns
  the date part (YYYY-MM-DD), resulting in payment_date being set to 00:00:00 when invoices
  are marked as paid.
  
  ## Solution
  Update the function to use `CURRENT_TIMESTAMP` instead of `CURRENT_DATE` so that:
  - The exact time of payment is captured (hours, minutes, seconds)
  - Proper chronological ordering is maintained in bank account movements
  - Timestamps respect the database timezone (America/Mexico_City)
  
  ## Impact
  - Only affects NEW invoices marked as paid going forward
  - Existing invoices with 00:00:00 timestamps are NOT modified
  - No data loss or backwards compatibility issues
  
  ## Changes
  - Line 28 and 37: Change `CURRENT_DATE` to `CURRENT_TIMESTAMP`
  - Function now properly handles TIMESTAMPTZ column type
*/

-- Drop and recreate the function with corrected timestamp logic
CREATE OR REPLACE FUNCTION set_invoice_payment_date()
RETURNS TRIGGER AS $$
BEGIN
  -- INSERT: If new invoice is being created with 'paid' status and no payment_date
  IF TG_OP = 'INSERT' THEN
    IF NEW.invoice_status = 'paid' AND NEW.payment_date IS NULL THEN
      NEW.payment_date := CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
  END IF;
  
  -- UPDATE: Handle status changes
  IF TG_OP = 'UPDATE' THEN
    -- If status is changing TO 'paid' and payment_date is still NULL, auto-set it
    IF OLD.invoice_status != 'paid' AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NULL THEN
      NEW.payment_date := CURRENT_TIMESTAMP;
    END IF;
    
    -- If status is changing FROM 'paid' to something else, clear payment_date
    -- (unless user explicitly set a payment_date during this update)
    IF OLD.invoice_status = 'paid' AND NEW.invoice_status != 'paid' THEN
      -- Only clear if payment_date wasn't just modified by user
      IF NEW.payment_date = OLD.payment_date THEN
        NEW.payment_date := NULL;
      END IF;
    END IF;
    
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update function comment to reflect timestamp usage
COMMENT ON FUNCTION set_invoice_payment_date IS 
  'Automatically sets payment_date to current timestamp (with time) when invoice_status changes to paid (if payment_date is NULL). Clears payment_date when status changes away from paid. Respects user-provided payment_date values.';
