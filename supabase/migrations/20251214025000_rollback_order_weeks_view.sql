/*
  # Rollback Order Weeks View - Revert to Direct Queries

  ## Problem
  The order_weeks_with_details view created in 20251214013957 is causing issues:
  - Newer orders show "Sin Semanas" even though data exists
  - Direct SQL queries work but view queries fail
  - View is not correctly handling RLS or data retrieval

  ## Root Cause
  Database views can have RLS inheritance issues and query planner differences.
  The original nested select syntax works correctly with Supabase's client.

  ## Solution
  Drop the view and revert to direct nested select queries which work reliably.

  ## Changes
  1. Drop order_weeks_with_details view
  2. Revoke any permissions granted to it
  3. Application code will be updated to use direct queries again

  ## Security
  - Original RLS policies remain in place and working
  - Direct queries respect RLS correctly
  - No security impact from this rollback
*/

-- Drop the view if it exists
DROP VIEW IF EXISTS order_weeks_with_details CASCADE;

-- Add comment for documentation
COMMENT ON TABLE order_weeks IS 
'Order weeks are queried directly with JOINs instead of through views for reliable RLS behavior';
