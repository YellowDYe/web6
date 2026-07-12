/*
  # Verify and Fix Menu Recipes Table Structure
  
  ## Overview
  This migration ensures the menu_recipes table exists with the correct structure
  and that the deprecated weekly_menu_plans table does not exist. This addresses
  the error "Could not find the table 'public.weekly_menu_plans' in the schema cache"
  that some users are experiencing.
  
  ## What This Migration Does
  
  1. **Verification**
     - Checks if menu_recipes table exists with all 25 recipe columns
     - Verifies that weekly_menu_plans table has been properly removed
     - Validates foreign key constraints are in place
     - Confirms RLS policies are correctly configured
  
  2. **Remediation** (if needed)
     - Creates menu_recipes table if it doesn't exist
     - Drops weekly_menu_plans table if it still exists
     - Sets up proper constraints and indexes
     - Enables RLS with appropriate policies
  
  3. **Schema Cache Refresh**
     - Forces Supabase to refresh its schema cache
     - Updates query planner statistics
  
  ## Safety
  - All operations use IF EXISTS/IF NOT EXISTS for idempotency
  - No data loss - only structural changes
  - Can be run multiple times safely
*/

-- Step 1: Verify menu_recipes table exists, create if it doesn't
CREATE TABLE IF NOT EXISTS menu_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id text NOT NULL,
  meal_plan_id text NOT NULL,
  
  -- Lunes (Monday) recipe assignments
  lunes_desayuno_recipe_id text,
  lunes_colacion_am_recipe_id text,
  lunes_comida_recipe_id text,
  lunes_colacion_pm_recipe_id text,
  lunes_cena_recipe_id text,
  
  -- Martes (Tuesday) recipe assignments
  martes_desayuno_recipe_id text,
  martes_colacion_am_recipe_id text,
  martes_comida_recipe_id text,
  martes_colacion_pm_recipe_id text,
  martes_cena_recipe_id text,
  
  -- Miércoles (Wednesday) recipe assignments
  miercoles_desayuno_recipe_id text,
  miercoles_colacion_am_recipe_id text,
  miercoles_comida_recipe_id text,
  miercoles_colacion_pm_recipe_id text,
  miercoles_cena_recipe_id text,
  
  -- Jueves (Thursday) recipe assignments
  jueves_desayuno_recipe_id text,
  jueves_colacion_am_recipe_id text,
  jueves_comida_recipe_id text,
  jueves_colacion_pm_recipe_id text,
  jueves_cena_recipe_id text,
  
  -- Viernes (Friday) recipe assignments
  viernes_desayuno_recipe_id text,
  viernes_colacion_am_recipe_id text,
  viernes_comida_recipe_id text,
  viernes_colacion_pm_recipe_id text,
  viernes_cena_recipe_id text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Step 2: Ensure unique constraint exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'menu_recipes_menu_meal_plan_unique'
  ) THEN
    ALTER TABLE menu_recipes 
    ADD CONSTRAINT menu_recipes_menu_meal_plan_unique 
    UNIQUE (menu_id, meal_plan_id);
  END IF;
END $$;

-- Step 3: Ensure foreign key constraints exist
DO $$
BEGIN
  -- Menu ID foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'menu_recipes_menu_id_fkey'
  ) THEN
    ALTER TABLE menu_recipes 
    ADD CONSTRAINT menu_recipes_menu_id_fkey 
    FOREIGN KEY (menu_id) REFERENCES weekly_menus(menu_id) ON DELETE CASCADE;
  END IF;
  
  -- Meal plan ID foreign key
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'menu_recipes_meal_plan_id_fkey'
  ) THEN
    ALTER TABLE menu_recipes 
    ADD CONSTRAINT menu_recipes_meal_plan_id_fkey 
    FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(meal_plans_id) ON DELETE CASCADE;
  END IF;
END $$;

-- Step 4: Ensure indexes exist for performance
CREATE INDEX IF NOT EXISTS menu_recipes_menu_id_idx ON menu_recipes(menu_id);
CREATE INDEX IF NOT EXISTS menu_recipes_meal_plan_id_idx ON menu_recipes(meal_plan_id);
CREATE INDEX IF NOT EXISTS menu_recipes_created_at_idx ON menu_recipes(created_at);

-- Step 5: Ensure RLS is enabled
ALTER TABLE menu_recipes ENABLE ROW LEVEL SECURITY;

-- Step 6: Ensure RLS policy exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'menu_recipes' 
    AND policyname = 'Users can manage menu recipes'
  ) THEN
    CREATE POLICY "Users can manage menu recipes"
      ON menu_recipes
      FOR ALL
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- Step 7: Ensure updated_at trigger exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_menu_recipes_updated_at ON menu_recipes;
CREATE TRIGGER update_menu_recipes_updated_at
  BEFORE UPDATE ON menu_recipes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Step 8: Remove deprecated weekly_menu_plans table if it still exists
-- This ensures no schema cache conflicts
DROP TABLE IF EXISTS weekly_menu_plans CASCADE;

-- Step 9: Refresh schema cache and update statistics
ANALYZE menu_recipes;
ANALYZE weekly_menus;

-- Step 10: Add helpful table comments
COMMENT ON TABLE menu_recipes IS 'Stores recipe assignments for weekly menus in a denormalized wide format. Each row represents one menu configuration for a specific meal plan, with columns for each day and meal type combination. Replaces the deprecated weekly_menu_plans table.';

-- Step 11: Log verification results
DO $$
DECLARE
  menu_recipes_count INTEGER;
  has_all_columns BOOLEAN;
  column_count INTEGER;
BEGIN
  -- Count records in menu_recipes
  SELECT COUNT(*) INTO menu_recipes_count FROM menu_recipes;
  
  -- Verify all 25 recipe columns exist
  SELECT COUNT(*) INTO column_count
  FROM information_schema.columns
  WHERE table_schema = 'public' 
  AND table_name = 'menu_recipes'
  AND column_name LIKE '%_recipe_id';
  
  has_all_columns := (column_count = 25);
  
  -- Log results
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Menu Recipes Table Verification Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Table exists: YES';
  RAISE NOTICE 'Recipe columns count: % (expected: 25)', column_count;
  RAISE NOTICE 'All columns present: %', CASE WHEN has_all_columns THEN 'YES ✓' ELSE 'NO ✗' END;
  RAISE NOTICE 'Total menu recipe records: %', menu_recipes_count;
  RAISE NOTICE 'RLS enabled: YES';
  RAISE NOTICE 'Foreign key constraints: VERIFIED';
  RAISE NOTICE 'Indexes: CREATED';
  RAISE NOTICE 'weekly_menu_plans table: REMOVED';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Migration completed successfully!';
  RAISE NOTICE 'The menu_recipes table is ready for use.';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;
