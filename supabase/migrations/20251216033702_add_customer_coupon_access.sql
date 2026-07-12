/*
  # Allow customers to view active coupons

  1. Changes
    - Add policy to allow authenticated users (including customers) to view active coupons
    - This enables customers to validate and apply coupon codes when placing orders
  
  2. Security
    - Customers can only view coupons that are active
    - Customers cannot view inactive coupons or manage coupons
*/

-- Allow all authenticated users (including customers) to view active coupons
CREATE POLICY "Authenticated users can view active coupons"
  ON coupons FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Allow authenticated users to record their own coupon usage
CREATE POLICY "Authenticated users can record their coupon usage"
  ON coupon_usage FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE auth_user_id = auth.uid()
    )
  );

-- Allow authenticated customers to view their own coupon usage
CREATE POLICY "Customers can view their own coupon usage"
  ON coupon_usage FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE auth_user_id = auth.uid()
    )
  );