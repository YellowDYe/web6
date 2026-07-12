/*
  # Create Family Members Table

  1. New Tables
    - `family_members`
      - `id` (uuid, primary key)
      - `family_member_id` (text, unique custom ID starting with FM-0001)
      - `customer_id` (uuid, foreign key to customers table)
      - `family_member_name` (text, member name)
      - `family_member_restrictions` (text array, ingredient IDs)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Constraints
    - Maximum 5 family members per customer
    - Customer must exist (foreign key)
    - Member name is required

  3. Security
    - Enable RLS on `family_members` table
    - Admin users can manage all family members
    - Customers can only manage their own family members

  4. Indexes
    - Index on customer_id for performance
*/

-- Create family_members table
CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_member_id text UNIQUE NOT NULL,
  customer_id uuid NOT NULL,
  family_member_name text NOT NULL,
  family_member_restrictions text[] DEFAULT ARRAY[]::text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT family_members_customer_id_fkey
    FOREIGN KEY (customer_id)
    REFERENCES customers(id)
    ON DELETE CASCADE
);

-- Create index on customer_id for performance
CREATE INDEX IF NOT EXISTS family_members_customer_id_idx
  ON family_members USING btree (customer_id);

-- Create index on family_member_id for lookups
CREATE INDEX IF NOT EXISTS family_members_family_member_id_idx
  ON family_members USING btree (family_member_id);

-- Create function to validate max 5 family members per customer
CREATE OR REPLACE FUNCTION validate_family_member_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (
    SELECT COUNT(*)
    FROM family_members
    WHERE customer_id = NEW.customer_id
  ) >= 5 THEN
    RAISE EXCEPTION 'Customer can have a maximum of 5 family members';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce family member limit
CREATE TRIGGER check_family_member_limit
  BEFORE INSERT ON family_members
  FOR EACH ROW
  EXECUTE FUNCTION validate_family_member_limit();

-- Create trigger to update updated_at column
CREATE TRIGGER update_family_members_updated_at
  BEFORE UPDATE ON family_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;

-- Policy for admin users to manage all family members
CREATE POLICY "Admin users can manage all family members"
  ON family_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.is_active = true
    )
  );

-- Policy for customers to view their own family members
CREATE POLICY "Customers can view own family members"
  ON family_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = family_members.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy for customers to create their own family members
CREATE POLICY "Customers can create own family members"
  ON family_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = family_members.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy for customers to update their own family members
CREATE POLICY "Customers can update own family members"
  ON family_members
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = family_members.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = family_members.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy for customers to delete their own family members
CREATE POLICY "Customers can delete own family members"
  ON family_members
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = family_members.customer_id
      AND customers.auth_user_id = auth.uid()
    )
  );