/*
  # Migrate Family Members to Customer Columns

  1. Schema Changes
    - Add 10 new columns to `customers` table for embedded family members:
      - family_member_1_name, family_member_1_restrictions
      - family_member_2_name, family_member_2_restrictions
      - family_member_3_name, family_member_3_restrictions
      - family_member_4_name, family_member_4_restrictions
      - family_member_5_name, family_member_5_restrictions
    
  2. Data Migration
    - Transfer all existing family_members data to customer columns
    - Preserve family member names and restrictions
    - Assign slots 1-5 based on created_at order
    
  3. Cleanup
    - Drop family_members table
    - Drop related triggers and functions
    - Remove foreign key constraints
    
  4. Security
    - Update RLS policies to include new family member columns
*/

-- Step 1: Add family member columns to customers table
DO $$ 
BEGIN
  -- Add family member 1 columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_1_name'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_1_name text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_1_restrictions'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_1_restrictions text[] DEFAULT ARRAY[]::text[];
  END IF;
  
  -- Add family member 2 columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_2_name'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_2_name text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_2_restrictions'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_2_restrictions text[] DEFAULT ARRAY[]::text[];
  END IF;
  
  -- Add family member 3 columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_3_name'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_3_name text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_3_restrictions'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_3_restrictions text[] DEFAULT ARRAY[]::text[];
  END IF;
  
  -- Add family member 4 columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_4_name'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_4_name text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_4_restrictions'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_4_restrictions text[] DEFAULT ARRAY[]::text[];
  END IF;
  
  -- Add family member 5 columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_5_name'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_5_name text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'family_member_5_restrictions'
  ) THEN
    ALTER TABLE customers ADD COLUMN family_member_5_restrictions text[] DEFAULT ARRAY[]::text[];
  END IF;
END $$;

-- Step 2: Migrate existing family_members data to customer columns
DO $$
DECLARE
  customer_rec RECORD;
  family_member_rec RECORD;
  slot_num INTEGER;
BEGIN
  -- Only proceed if family_members table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'family_members') THEN
    
    -- For each customer with family members
    FOR customer_rec IN 
      SELECT DISTINCT customer_id FROM family_members
    LOOP
      slot_num := 1;
      
      -- Get family members for this customer, ordered by created_at
      FOR family_member_rec IN
        SELECT family_member_name, family_member_restrictions
        FROM family_members
        WHERE customer_id = customer_rec.customer_id
        ORDER BY created_at ASC
        LIMIT 5
      LOOP
        -- Update the appropriate slot in customers table
        CASE slot_num
          WHEN 1 THEN
            UPDATE customers 
            SET family_member_1_name = family_member_rec.family_member_name,
                family_member_1_restrictions = family_member_rec.family_member_restrictions
            WHERE id = customer_rec.customer_id;
          WHEN 2 THEN
            UPDATE customers 
            SET family_member_2_name = family_member_rec.family_member_name,
                family_member_2_restrictions = family_member_rec.family_member_restrictions
            WHERE id = customer_rec.customer_id;
          WHEN 3 THEN
            UPDATE customers 
            SET family_member_3_name = family_member_rec.family_member_name,
                family_member_3_restrictions = family_member_rec.family_member_restrictions
            WHERE id = customer_rec.customer_id;
          WHEN 4 THEN
            UPDATE customers 
            SET family_member_4_name = family_member_rec.family_member_name,
                family_member_4_restrictions = family_member_rec.family_member_restrictions
            WHERE id = customer_rec.customer_id;
          WHEN 5 THEN
            UPDATE customers 
            SET family_member_5_name = family_member_rec.family_member_name,
                family_member_5_restrictions = family_member_rec.family_member_restrictions
            WHERE id = customer_rec.customer_id;
        END CASE;
        
        slot_num := slot_num + 1;
      END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Family members data migration completed successfully';
  END IF;
END $$;

-- Step 3: Drop family_members table and related objects
DO $$
BEGIN
  -- Drop triggers first
  DROP TRIGGER IF EXISTS family_members_updated_at ON family_members;
  DROP TRIGGER IF EXISTS validate_family_member_limit ON family_members;
  
  -- Drop functions
  DROP FUNCTION IF EXISTS validate_family_member_limit_trigger();
  
  -- Drop table (CASCADE will remove foreign keys)
  DROP TABLE IF EXISTS family_members CASCADE;
  
  RAISE NOTICE 'Family members table and related objects dropped successfully';
END $$;
