/*
  # Fix Anonymous User Permissions
  
  1. Permissions
    - Grant anon users access to create_customer_account function
    - Ensure check_customer_email_exists is accessible to anon users
    
  2. Purpose
    - Allow non-logged-in users to complete signup
    - Allow non-logged-in users to check email availability
*/

-- Grant permission to anonymous users for customer signup
GRANT EXECUTE ON FUNCTION create_customer_account(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb) TO anon, authenticated;

-- Ensure check_customer_email_exists is accessible to anonymous users
GRANT EXECUTE ON FUNCTION check_customer_email_exists(text) TO anon, authenticated;
