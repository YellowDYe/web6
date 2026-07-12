/*
  # Remove unique constraint from customer email

  1. Changes
    - Remove unique constraint on `customers.customer_email`
    - Drop the unique index `customers_customer_email_key`
    - Keep the regular index for performance on email searches

  2. Security
    - No changes to RLS policies
    - Maintains existing authentication and access controls

  This allows multiple customers to share the same email address while keeping
  the customer_id as the only unique identifier.
*/

-- Drop the unique constraint on customer_email
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'customers_customer_email_key' 
    AND table_name = 'customers'
  ) THEN
    ALTER TABLE customers DROP CONSTRAINT customers_customer_email_key;
  END IF;
END $$;

-- Drop the unique index on customer_email if it exists
DROP INDEX IF EXISTS customers_customer_email_key;

-- Ensure we still have a regular index for performance
CREATE INDEX IF NOT EXISTS customers_email_search_idx ON customers(customer_email);