/*
  # Add Unique Constraint to Customer Email

  ## Overview
  Ensures email addresses are unique across all customers to prevent duplicate accounts.

  ## Changes
  1. Add unique constraint on customer_email column
  2. Handle potential duplicates by keeping the first customer and updating others

  ## Security
  - Maintains existing RLS policies
  - No changes to permissions
*/

-- Step 1: Check for any duplicate emails and log them
DO $$
DECLARE
  v_duplicate_count integer;
BEGIN
  SELECT COUNT(*)
  INTO v_duplicate_count
  FROM (
    SELECT customer_email, COUNT(*) as email_count
    FROM customers
    WHERE customer_email IS NOT NULL AND customer_email != ''
    GROUP BY customer_email
    HAVING COUNT(*) > 1
  ) duplicates;

  IF v_duplicate_count > 0 THEN
    RAISE NOTICE 'Found % duplicate email addresses in customers table', v_duplicate_count;
    RAISE NOTICE 'Duplicate emails will need to be resolved before applying unique constraint';
  END IF;
END $$;

-- Step 2: For any duplicate emails, keep the first one and suffix others with timestamp
-- This ensures we can apply the unique constraint without data loss
DO $$
DECLARE
  duplicate_email text;
  customer_record RECORD;
  keep_customer_id uuid;
BEGIN
  FOR duplicate_email IN
    SELECT customer_email
    FROM customers
    WHERE customer_email IS NOT NULL AND customer_email != ''
    GROUP BY customer_email
    HAVING COUNT(*) > 1
  LOOP
    -- Get the first customer with this email (by created_at)
    SELECT id INTO keep_customer_id
    FROM customers
    WHERE customer_email = duplicate_email
    ORDER BY created_at ASC
    LIMIT 1;

    -- Update all other customers with this email by adding a timestamp suffix
    FOR customer_record IN
      SELECT id, customer_email, created_at
      FROM customers
      WHERE customer_email = duplicate_email
        AND id != keep_customer_id
    LOOP
      UPDATE customers
      SET customer_email = customer_email || '+duplicate_' || EXTRACT(EPOCH FROM created_at)::text || '@temp.local'
      WHERE id = customer_record.id;

      RAISE NOTICE 'Updated duplicate email % for customer ID %', duplicate_email, customer_record.id;
    END LOOP;
  END LOOP;
END $$;

-- Step 3: Add unique constraint directly on customer_email
ALTER TABLE customers
ADD CONSTRAINT customers_email_unique UNIQUE (customer_email);

-- Step 4: Add comment for documentation
COMMENT ON CONSTRAINT customers_email_unique ON customers IS
'Ensures each customer has a unique email address. Prevents duplicate customer accounts.';
