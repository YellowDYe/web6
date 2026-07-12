/*
  # Sync Invoice Status from PayPal Invoice Status
  
  ## Overview
  This migration creates an automatic synchronization mechanism that updates the 
  invoice_status field based on changes to the paypal_invoice_status field.
  
  ## Status Mapping Rules
  
  When paypal_invoice_status changes, invoice_status is automatically updated as follows:
  
  - **paid** or **marked_as_paid** → invoice_status becomes **paid**
  - **cancelled** → invoice_status becomes **cancelled**  
  - **draft**, **sent**, **refunded**, **scheduled**, or any other status → invoice_status becomes **draft**
  
  ## What This Migration Does
  
  1. **Trigger Function**
     - Creates `sync_invoice_status_from_paypal()` function
     - Monitors changes to the `paypal_invoice_status` column
     - Automatically updates `invoice_status` based on PayPal status
     - Only updates when paypal_invoice_status actually changes
     - Preserves manual invoice_status changes when no PayPal status exists
  
  2. **Database Trigger**
     - Creates trigger on the `invoices` table
     - Fires BEFORE UPDATE on each row
     - Ensures consistent status synchronization at the database level
  
  3. **Benefits**
     - Automatic status synchronization from PayPal webhooks
     - Consistent status updates across all entry points
     - Prevents status inconsistencies between PayPal and local records
     - Works seamlessly with existing webhook handlers
  
  ## Important Notes
  - This trigger only affects invoices that have a paypal_invoice_status
  - Manual invoice updates without PayPal integration remain unaffected
  - The trigger maintains the existing updated_at timestamp behavior
  - Status changes are logged through normal application audit trails
*/

-- Create function to sync invoice status from PayPal status
CREATE OR REPLACE FUNCTION sync_invoice_status_from_paypal()
RETURNS TRIGGER AS $$
BEGIN
  -- Only sync if paypal_invoice_status has changed and is not null
  IF NEW.paypal_invoice_status IS NOT NULL 
     AND (OLD.paypal_invoice_status IS NULL 
          OR OLD.paypal_invoice_status IS DISTINCT FROM NEW.paypal_invoice_status) THEN
    
    -- Map PayPal status to invoice status
    CASE LOWER(NEW.paypal_invoice_status)
      -- Mark as paid when PayPal confirms payment
      WHEN 'paid', 'marked_as_paid' THEN
        NEW.invoice_status := 'paid';
      
      -- Mark as cancelled when PayPal invoice is cancelled
      WHEN 'cancelled' THEN
        NEW.invoice_status := 'cancelled';
      
      -- For all other PayPal statuses (draft, sent, refunded, scheduled, etc.)
      -- keep invoice as draft unless it was manually set to cancelled
      ELSE
        IF NEW.invoice_status != 'cancelled' THEN
          NEW.invoice_status := 'draft';
        END IF;
    END CASE;
    
    -- Log the status change for debugging
    RAISE NOTICE 'Invoice % status synced: paypal_invoice_status=% → invoice_status=%', 
      NEW.invoice_number, 
      NEW.paypal_invoice_status, 
      NEW.invoice_status;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS sync_invoice_status_trigger ON invoices;

-- Create trigger to automatically sync invoice status
CREATE TRIGGER sync_invoice_status_trigger
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION sync_invoice_status_from_paypal();

-- Add helpful comments
COMMENT ON FUNCTION sync_invoice_status_from_paypal() IS 
  'Automatically syncs invoice_status based on paypal_invoice_status changes. Maps paid/marked_as_paid to paid, cancelled to cancelled, and all others to draft.';

COMMENT ON TRIGGER sync_invoice_status_trigger ON invoices IS 
  'Ensures invoice_status stays synchronized with paypal_invoice_status whenever PayPal status is updated.';

-- Verify the trigger was created
DO $$
DECLARE
  trigger_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO trigger_count
  FROM pg_trigger
  WHERE tgname = 'sync_invoice_status_trigger';
  
  IF trigger_count > 0 THEN
    RAISE NOTICE '═══════════════════════════════════════════════════════';
    RAISE NOTICE 'Invoice Status Synchronization Migration Complete';
    RAISE NOTICE '═══════════════════════════════════════════════════════';
    RAISE NOTICE 'Trigger function: sync_invoice_status_from_paypal() ✓';
    RAISE NOTICE 'Trigger: sync_invoice_status_trigger ✓';
    RAISE NOTICE '';
    RAISE NOTICE 'Status Mapping:';
    RAISE NOTICE '  • paid/marked_as_paid → paid';
    RAISE NOTICE '  • cancelled → cancelled';
    RAISE NOTICE '  • draft/sent/refunded/scheduled → draft';
    RAISE NOTICE '';
    RAISE NOTICE 'Invoice status will now automatically sync from PayPal!';
    RAISE NOTICE '═══════════════════════════════════════════════════════';
  ELSE
    RAISE WARNING 'Trigger was not created successfully!';
  END IF;
END $$;