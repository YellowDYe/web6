/*
  # Enable RLS on Bank Accounts Table
  
  1. Problem
    - RLS is disabled on bank_accounts table
    - Policies exist but are not being enforced
    - This may cause frontend queries to fail
  
  2. Solution
    - Enable RLS on bank_accounts table
    - Verify policies are working correctly
*/

-- Enable RLS on bank_accounts table
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
