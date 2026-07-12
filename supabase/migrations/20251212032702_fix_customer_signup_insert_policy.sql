/*
  # Fix Customer Signup - Add INSERT Permission
  
  ## Problem
  When customers sign up, the create_customer_account function fails because:
  1. There's no RLS policy allowing INSERT on customers table
  2. The GRANT statement only includes SELECT and UPDATE, not INSERT
  
  ## Solution
  1. Add RLS policy to allow authenticated users to insert their own customer record
  2. Update GRANT to include INSERT permission
  3. Ensure function can create customer records successfully
  
  ## Changes
  - Add "Customers can create own account" INSERT policy
  - Update GRANT to include INSERT permission
*/

-- Add INSERT policy for customer signup
CREATE POLICY "Customers can create own account"
  ON customers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = auth_user_id);

-- Update grants to include INSERT permission
GRANT INSERT ON customers TO authenticated;
