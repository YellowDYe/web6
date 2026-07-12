/*
  # Fix Weeks RLS - Remove Redundant Customer Policy
  
  ## Problem
  Orders display "Sin Semanas" even though:
  - Data exists in the database
  - RLS policy "All authenticated users can view weeks" allows access with USING (true)
  - Direct SQL queries return correct data
  
  ## Root Cause
  The "Customers can view weeks in their orders" policy contains a complex subquery that  
  references order_weeks, creating a circular dependency issue when the frontend performs  
  nested foreign key selects like:
  
  ```
  order_weeks.select('*, weeks!order_weeks_week_id_fkey(week_name)')
  ```
  
  When Supabase PostgREST evaluates this nested select, it checks the weeks RLS policies.
  The customer policy's subquery tries to join back to order_weeks, causing:
  - Query planner confusion
  - Potential circular reference
  - NULL results even though data exists
  
  ## Solution
  Drop the redundant "Customers can view weeks in their orders" policy because:
  1. The "All authenticated users can view weeks" policy already grants access to everyone
  2. Weeks are reference data (date ranges) - not sensitive information
  3. The complex subquery is unnecessary and causes nested select failures
  4. Admin and customer users will both use the simple USING (true) policy
  
  ## Security Impact
  - ✅ No security degradation - weeks remain read-only via the permissive SELECT policy
  - ✅ Admin policies for INSERT/UPDATE/DELETE remain unchanged
  - ✅ Customers retain full read access through the "All authenticated users" policy
  - ✅ Weeks are reference data without sensitive information
  
  ## Changes
  1. Drop "Customers can view weeks in their orders" policy
  2. Keep "All authenticated users can view weeks" policy (USING true)
  3. Keep "Admin users can manage all weeks" policy (for write operations)
*/

-- Drop the problematic customer-specific policy with circular subquery
DROP POLICY IF EXISTS "Customers can view weeks in their orders" ON weeks;

-- Verify that the permissive policy exists and will handle all SELECT queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'weeks'
    AND policyname = 'All authenticated users can view weeks'
    AND cmd = 'SELECT'
  ) THEN
    RAISE EXCEPTION 'Required policy "All authenticated users can view weeks" does not exist';
  END IF;
END $$;

-- Add comment for future reference
COMMENT ON TABLE weeks IS 
  'Weeks are reference data accessible to all authenticated users via simple RLS policy. Complex customer-specific policy was removed to fix nested select issues with foreign key hints.';
