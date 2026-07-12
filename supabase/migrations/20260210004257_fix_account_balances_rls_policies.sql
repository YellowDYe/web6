/*
  # Fix Account Balances RLS Policies

  1. Problem
    - account_balances table only has SELECT policy
    - Triggers need to INSERT new balance records
    - Transfer creation fails with RLS violation

  2. Solution
    - Add INSERT policy for authenticated users
    - Triggers run as SECURITY DEFINER so they'll use the function owner's permissions
    - But we also need the base policy for the function to work

  3. Changes
    - Add INSERT policy for account_balances table
    - Allow authenticated users to insert balance records
*/

-- Drop existing policies to start fresh
DROP POLICY IF EXISTS "Admin can view balance history" ON account_balances;
DROP POLICY IF EXISTS "Users can view all balances" ON account_balances;
DROP POLICY IF EXISTS "Users can insert balances" ON account_balances;
DROP POLICY IF EXISTS "Users can update balances" ON account_balances;

-- Policy: Authenticated users can view all balance history
CREATE POLICY "Authenticated users can view balance history"
  ON account_balances
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can insert balance records (needed for triggers)
CREATE POLICY "Authenticated users can insert balance records"
  ON account_balances
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Add helpful comment
COMMENT ON TABLE account_balances IS
  'Balance history table. Each row represents a balance change event. Current balance is the latest row per account_id.';
