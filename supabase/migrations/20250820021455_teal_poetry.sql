/*
  # Add 'pagado' status to orders table

  1. Database Changes
    - Update the order_status check constraint to include 'pagado' status
    - This allows orders to be marked as paid during creation

  2. Security
    - No RLS changes needed as existing policies cover all status values
    - Maintains existing access control patterns

  3. Validation
    - Ensures 'pagado' is a valid order status alongside existing statuses
    - Preserves data integrity with proper constraint validation
*/

-- Drop the existing check constraint
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Add the new check constraint that includes 'pagado'
ALTER TABLE orders ADD CONSTRAINT orders_status_check 
  CHECK (order_status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'cancelled'::text, 'delivered'::text, 'pagado'::text]));