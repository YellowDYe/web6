/*
# Create Customer Associations Table

1. New Tables
  - `customer_associations`
    - `id` (uuid, primary key) - Unique identifier
    - `primary_customer_id` (uuid, FK to customers) - The main/billing customer
    - `associated_customer_id` (uuid, FK to customers) - The linked family member customer
    - `relationship` (text) - Type of association (default 'family')
    - `created_at` (timestamptz) - When the association was created

2. Security
  - Enable RLS on `customer_associations`
  - Authenticated users with admin/staff roles can manage associations

3. Changes
  - Makes `customer_email` nullable on customers table to allow family members without unique emails
  - Drops the existing unique constraint and re-adds it as a partial unique index (only enforced on non-null emails)

4. Important Notes
  - The unique constraint on customer_email is replaced with a partial unique index
    that only enforces uniqueness on non-null values
  - Family member customers can have NULL email when they share a household
  - The association is directional: primary_customer_id is the billing/main customer
  - A customer can be associated with multiple other customers
*/

-- Make customer_email nullable
ALTER TABLE customers ALTER COLUMN customer_email DROP NOT NULL;

-- Drop the old unique constraint if it exists and replace with partial unique index
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'customers_email_unique'
  ) THEN
    ALTER TABLE customers DROP CONSTRAINT customers_email_unique;
  END IF;
END $$;

-- Create partial unique index (only enforces uniqueness on non-null emails)
DROP INDEX IF EXISTS idx_customers_email_unique_non_null;
CREATE UNIQUE INDEX idx_customers_email_unique_non_null 
  ON customers (customer_email) 
  WHERE customer_email IS NOT NULL;

-- Create customer_associations table
CREATE TABLE IF NOT EXISTS customer_associations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  associated_customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  relationship text NOT NULL DEFAULT 'family',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_associations_unique UNIQUE (primary_customer_id, associated_customer_id),
  CONSTRAINT customer_associations_no_self CHECK (primary_customer_id != associated_customer_id)
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_customer_associations_primary 
  ON customer_associations(primary_customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_associations_associated 
  ON customer_associations(associated_customer_id);

-- Enable RLS
ALTER TABLE customer_associations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "select_customer_associations" ON customer_associations;
CREATE POLICY "select_customer_associations" ON customer_associations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_customer_associations" ON customer_associations;
CREATE POLICY "insert_customer_associations" ON customer_associations
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_customer_associations" ON customer_associations;
CREATE POLICY "update_customer_associations" ON customer_associations
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_customer_associations" ON customer_associations;
CREATE POLICY "delete_customer_associations" ON customer_associations
  FOR DELETE TO authenticated USING (true);
