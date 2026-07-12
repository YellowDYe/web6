/*
# Add Invoice Group ID to Orders and Invoices

1. Modified Tables
  - `orders`
    - Added `invoice_group_id` (uuid, nullable) - Groups multiple orders that share one invoice
  - `invoices`
    - Added `invoice_group_id` (uuid, nullable) - Identifies the invoice group

2. Important Notes
  - When invoice_group_id is NULL, the order has its own standalone invoice (backward compatible)
  - When multiple orders share the same invoice_group_id, they share a single invoice
  - This enables the family member workflow: 1 invoice per household, 1 order per family member
  - The invoice's order_id field remains for backward compatibility with existing single-order invoices
  - For grouped orders, query invoices by invoice_group_id instead of order_id
*/

-- Add invoice_group_id to orders
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'invoice_group_id'
  ) THEN
    ALTER TABLE orders ADD COLUMN invoice_group_id uuid;
  END IF;
END $$;

-- Add invoice_group_id to invoices
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'invoice_group_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN invoice_group_id uuid;
  END IF;
END $$;

-- Index for fast grouped order lookups
CREATE INDEX IF NOT EXISTS idx_orders_invoice_group_id 
  ON orders(invoice_group_id) WHERE invoice_group_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_invoice_group_id 
  ON invoices(invoice_group_id) WHERE invoice_group_id IS NOT NULL;
