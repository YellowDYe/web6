/*
  # Add customer read access to delivery_options and meal_plans

  ## Problem
  Customers could not place orders because:
  1. delivery_options: only app_users (admins) could SELECT — customers got empty results,
     so selectedDeliveryOption stayed null and the cart button was always disabled.
  2. meal_plans: customers could only see plans they had already ordered, meaning
     first-time customers (or customers browsing plans) saw no meal plans.

  ## Changes
  - delivery_options: add SELECT policy for authenticated customers
  - meal_plans: expand SELECT policy to also allow all authenticated customers to read plans
*/

-- Allow customers to read delivery options
CREATE POLICY "Customers can view delivery options"
  ON delivery_options
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
  );

-- Allow all authenticated customers to view meal plans (needed to browse/order)
CREATE POLICY "Customers can view all meal plans"
  ON meal_plans
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
  );
