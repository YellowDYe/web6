/*
  # Cleanup Duplicate Weeks Policy

  ## Problem
  The "Users can manage weeks" policy created in migration 20250809023325_jade_island.sql
  uses USING (true) which is too permissive and may conflict with the newer, more specific
  policies for admin and customer users.

  ## Solution
  Drop the old "Users can manage weeks" policy since we now have:
  - "Admin users can manage all weeks" (for admin users)
  - "Customers can view weeks in their orders" (for customer users)

  These newer policies are more specific and secure.

  ## Changes
  1. Drop the old "Users can manage weeks" policy if it exists
  2. Verify the newer policies are in place

  ## Security Notes
  - RLS remains enabled on the weeks table
  - Admin users maintain full access through their specific policy
  - Customers maintain read access to their order weeks through their specific policy
  - This change makes the security model more explicit and maintainable
*/

-- Drop the old permissive policy if it exists
DROP POLICY IF EXISTS "Users can manage weeks" ON weeks;

-- Verify that the admin and customer policies exist
-- If they don't exist, this will error and prevent the migration from completing
DO $$
BEGIN
  -- Check for admin policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'weeks'
    AND policyname = 'Admin users can manage all weeks'
  ) THEN
    RAISE EXCEPTION 'Admin policy "Admin users can manage all weeks" does not exist on weeks table. This migration requires the admin policy to be in place first.';
  END IF;

  -- Check for customer policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'weeks'
    AND policyname = 'Customers can view weeks in their orders'
  ) THEN
    RAISE EXCEPTION 'Customer policy "Customers can view weeks in their orders" does not exist on weeks table. This migration requires the customer policy to be in place first.';
  END IF;
END $$;
