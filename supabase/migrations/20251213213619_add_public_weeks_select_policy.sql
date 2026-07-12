/*
  # Add Public SELECT Policy for Weeks Table
  
  ## Problem
  Orders are displaying "Sin Semanas" and "Sin Fecha" because the weeks table RLS policies
  are too restrictive for JOIN queries. When orders JOIN with weeks, the RLS on weeks
  prevents the data from being returned even for authorized users.
  
  ## Solution
  Add a simple permissive SELECT policy that allows all authenticated users to view weeks.
  This is safe because:
  - Weeks are reference data (date ranges) that all users need to see
  - Write operations remain protected by existing admin-only policies
  - This fixes JOIN issues while maintaining security
  
  ## Changes
  1. Add new SELECT policy for all authenticated users on weeks table
  2. Keep existing policies for admin management and customer-specific views
  
  ## Security Impact
  - ✅ Read-only access for all authenticated users
  - ✅ Write operations still require admin privileges
  - ✅ No sensitive data exposed (weeks are just date ranges)
*/

-- Add a general SELECT policy for all authenticated users
-- This allows weeks to be returned in JOIN queries
CREATE POLICY "All authenticated users can view weeks"
  ON weeks
  FOR SELECT
  TO authenticated
  USING (true);

-- Note: Existing policies remain:
-- - "Admin users can manage all weeks" - for admin write operations
-- - "Customers can view weeks in their orders" - for customer-specific filtering
-- The new policy is additive and helps with JOIN scenarios