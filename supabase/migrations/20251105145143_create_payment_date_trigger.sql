/*
  # Create Trigger to Auto-Set Payment Date on Invoice Status Change
  
  1. Trigger Function
    - Auto-sets payment_date to current date when invoice_status changes to 'paid'
    - Only sets if payment_date is NULL (respects user-provided dates)
    - Clears payment_date when status changes from 'paid' to 'draft' or 'cancelled'
    - Allows users to manually edit payment_date at any time
  
  2. Trigger Installation
    - BEFORE INSERT: Set payment_date if status is 'paid'
    - BEFORE UPDATE: Set or clear payment_date based on status changes
  
  3. Behavior
    - If user provides payment_date explicitly, respect it
    - If status becomes 'paid' and payment_date is NULL, set to current date
    - If status changes from 'paid' to non-paid, clear payment_date
    - Users can edit payment_date manually after it's been auto-set
*/

-- Create function to handle payment_date auto-setting
CREATE OR REPLACE FUNCTION set_invoice_payment_date()
RETURNS TRIGGER AS $$
BEGIN
  -- INSERT: If new invoice is being created with 'paid' status and no payment_date
  IF TG_OP = 'INSERT' THEN
    IF NEW.invoice_status = 'paid' AND NEW.payment_date IS NULL THEN
      NEW.payment_date := CURRENT_DATE;
    END IF;
    RETURN NEW;
  END IF;
  
  -- UPDATE: Handle status changes
  IF TG_OP = 'UPDATE' THEN
    -- If status is changing TO 'paid' and payment_date is still NULL, auto-set it
    IF OLD.invoice_status != 'paid' AND NEW.invoice_status = 'paid' AND NEW.payment_date IS NULL THEN
      NEW.payment_date := CURRENT_DATE;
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

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trg_set_invoice_payment_date ON invoices;

-- Create trigger on invoices table
CREATE TRIGGER trg_set_invoice_payment_date
  BEFORE INSERT OR UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION set_invoice_payment_date();

-- Add helpful comment
COMMENT ON FUNCTION set_invoice_payment_date IS 
  'Automatically sets payment_date to current date when invoice_status changes to paid (if payment_date is NULL). Clears payment_date when status changes away from paid. Respects user-provided payment_date values.';
