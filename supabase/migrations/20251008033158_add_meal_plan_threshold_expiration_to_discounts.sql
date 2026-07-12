/*
  # Add Meal Plan, Threshold, and Expiration to Discounts

  1. Schema Changes
    - Add `meal_plans_id` column to `discounts` table as foreign key to `meal_plans`
    - Add `threshold` column to store minimum dish count required (integer)
    - Add `expires_at` column for optional expiration dates (nullable timestamptz)
    - Create composite unique constraint on `meal_plans_id` and `threshold`
    - Create indexes for efficient queries on meal_plans_id, threshold, and expires_at
    
  2. Migration Steps
    - Add new columns with nullable constraints first
    - Populate data from existing discount names (auto-migration)
    - Add foreign key constraint after data population
    - Create indexes for performance
    - Add unique constraint to prevent duplicate meal plan + threshold combinations

  3. Data Migration
    - Parse existing discount names to extract meal plan name and threshold value
    - Map meal plan names to meal_plans_id (Balance -> MP1, Fitness -> MP3, Low Carb -> MP2)
    - Update each discount record with corresponding meal_plans_id and threshold
    - Set expires_at to NULL for all existing discounts (indefinite)

  4. Security
    - No RLS changes needed as discounts table already has proper policies
*/

-- Step 1: Add new columns as nullable first (to allow data migration)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'discounts' AND column_name = 'meal_plans_id'
  ) THEN
    ALTER TABLE discounts ADD COLUMN meal_plans_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'discounts' AND column_name = 'threshold'
  ) THEN
    ALTER TABLE discounts ADD COLUMN threshold integer;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'discounts' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE discounts ADD COLUMN expires_at timestamptz;
  END IF;
END $$;

-- Step 2: Migrate existing discount data
-- Parse discount names and populate meal_plans_id and threshold
UPDATE discounts
SET 
  meal_plans_id = CASE
    WHEN discount_name LIKE 'Balance%' THEN 'MP1'
    WHEN discount_name LIKE 'Fitness%' THEN 'MP3'
    WHEN discount_name LIKE 'Low Carb%' THEN 'MP2'
    ELSE NULL
  END,
  threshold = CAST(
    SUBSTRING(discount_name FROM '(\d+) platillos') AS integer
  ),
  expires_at = NULL
WHERE meal_plans_id IS NULL;

-- Step 3: Add NOT NULL constraints after data migration
ALTER TABLE discounts 
  ALTER COLUMN meal_plans_id SET NOT NULL,
  ALTER COLUMN threshold SET NOT NULL;

-- Step 4: Add foreign key constraint to meal_plans table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'discounts' AND constraint_name = 'discounts_meal_plans_id_fkey'
  ) THEN
    ALTER TABLE discounts 
      ADD CONSTRAINT discounts_meal_plans_id_fkey 
      FOREIGN KEY (meal_plans_id) 
      REFERENCES meal_plans(meal_plans_id) 
      ON DELETE RESTRICT;
  END IF;
END $$;

-- Step 5: Add check constraint to ensure positive threshold
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'discounts' AND constraint_name = 'discounts_threshold_positive'
  ) THEN
    ALTER TABLE discounts 
      ADD CONSTRAINT discounts_threshold_positive 
      CHECK (threshold > 0);
  END IF;
END $$;

-- Step 6: Add unique constraint to prevent duplicate meal plan + threshold combinations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'discounts' AND constraint_name = 'discounts_meal_plan_threshold_unique'
  ) THEN
    ALTER TABLE discounts 
      ADD CONSTRAINT discounts_meal_plan_threshold_unique 
      UNIQUE (meal_plans_id, threshold);
  END IF;
END $$;

-- Step 7: Create indexes for efficient queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'discounts' AND indexname = 'discounts_meal_plans_id_idx'
  ) THEN
    CREATE INDEX discounts_meal_plans_id_idx ON discounts(meal_plans_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'discounts' AND indexname = 'discounts_threshold_idx'
  ) THEN
    CREATE INDEX discounts_threshold_idx ON discounts(threshold);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'discounts' AND indexname = 'discounts_expires_at_idx'
  ) THEN
    CREATE INDEX discounts_expires_at_idx ON discounts(expires_at) WHERE expires_at IS NOT NULL;
  END IF;
END $$;

-- Step 8: Create composite index for active discounts query
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'discounts' AND indexname = 'discounts_meal_plan_threshold_idx'
  ) THEN
    CREATE INDEX discounts_meal_plan_threshold_idx ON discounts(meal_plans_id, threshold);
  END IF;
END $$;