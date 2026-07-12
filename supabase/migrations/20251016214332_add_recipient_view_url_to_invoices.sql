/*
  # Add recipient_view_url to invoices table

  1. Changes
    - Add `recipient_view_url` column to invoices table to store PayPal shareable invoice link
    - This URL allows customers to view and pay the invoice directly in PayPal

  2. Details
    - Column: `recipient_view_url` (text, nullable)
    - Extracted from PayPal API response links array (rel: "payer-view")
    - Used for sharing invoice links with customers via copy-to-clipboard feature
*/

-- Add recipient_view_url column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'recipient_view_url'
  ) THEN
    ALTER TABLE invoices ADD COLUMN recipient_view_url text;
    
    RAISE NOTICE 'Added recipient_view_url column to invoices table';
  ELSE
    RAISE NOTICE 'recipient_view_url column already exists in invoices table';
  END IF;
END $$;

-- Add helpful comment
COMMENT ON COLUMN invoices.recipient_view_url IS 'PayPal shareable link for customers to view and pay the invoice';

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS invoices_recipient_view_url_idx ON invoices(recipient_view_url) WHERE recipient_view_url IS NOT NULL;

-- Refresh table statistics
ANALYZE invoices;
