/*
  # Fix Duplicate create_customer_account Functions
  
  1. Changes
    - Drop the incorrect function signature with 26 parameters
    - Keep only the correct function with 20 parameters
    - Ensure anonymous users can execute it
*/

-- Drop the wrong function signature (the one with 26 parameters)
DROP FUNCTION IF EXISTS create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb,
  text, text, text, text, text, text, text, text, text, text, text, text
);

-- Ensure the correct function has proper grants for both anon and authenticated users
GRANT EXECUTE ON FUNCTION create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text, 
  text, text, text, text, text, text, uuid, jsonb
) TO anon, authenticated;
