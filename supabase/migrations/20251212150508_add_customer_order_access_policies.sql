/*
  # Add Customer Access Policies for Orders

  ## Overview
  Allow authenticated customers to view their own order history, order weeks, and invoices
  through the public customer portal.

  ## Changes

  1. **Orders Table RLS**
     - Add policy: Customers can SELECT their own orders
     - Verifies customer's auth_user_id matches the order's customer

  2. **Order Weeks Table RLS**
     - Add policy: Customers can SELECT order weeks for their orders
     - Verifies through orders -> customers relationship

  3. **Invoices Table RLS**
     - Add policy: Customers can SELECT invoices for their orders
     - Verifies through orders -> customers relationship

  ## Security Notes
  - Customers can ONLY view their own data (read-only access)
  - Admin policies remain unchanged (full access via app_users table)
  - No INSERT, UPDATE, or DELETE permissions for customers
  - All queries verify auth_user_id matches customer ownership
*/

-- Enable RLS on orders table if not already enabled
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Enable RLS on order_weeks table if not already enabled
ALTER TABLE order_weeks ENABLE ROW LEVEL SECURITY;

-- Enable RLS on invoices table if not already enabled
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Drop existing customer policies if they exist
DROP POLICY IF EXISTS "Customers can view their own orders" ON orders;
DROP POLICY IF EXISTS "Customers can view their order weeks" ON order_weeks;
DROP POLICY IF EXISTS "Customers can view their invoices" ON invoices;

-- Policy: Customers can view their own orders
-- Note: orders.customer_id is text (e.g., "CUST-0054") matching customers.customer_id
CREATE POLICY "Customers can view their own orders"
  ON orders
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.customer_id = orders.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view order weeks for their orders
CREATE POLICY "Customers can view their order weeks"
  ON order_weeks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = order_weeks.order_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view invoices for their orders
CREATE POLICY "Customers can view their invoices"
  ON invoices
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = invoices.order_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Grant SELECT permissions to authenticated users
GRANT SELECT ON orders TO authenticated;
GRANT SELECT ON order_weeks TO authenticated;
GRANT SELECT ON invoices TO authenticated;
