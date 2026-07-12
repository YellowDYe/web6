/*
  # Migrate weekly_menu_plans data to menu_recipes table
  
  ## Overview
  This migration transforms normalized weekly_menu_plans rows into denormalized 
  columns in the new menu_recipes table, using a pivot operation to convert
  rows into columns.
  
  ## Migration Strategy
  1. Create backup of weekly_menu_plans
  2. Pivot data from weekly_menu_plans into menu_recipes using CASE statements
  3. Validate data integrity after migration
  
  ## Data Transformation
  - Each unique (menu_id, meal_plan_id) combination becomes one row
  - recipe_id values are pivoted into the appropriate day/meal_type columns
  - NULL values remain NULL (no recipe assigned)
  
  ## Validation
  - Verify row counts match expected menu/meal_plan combinations
  - Verify recipe assignment counts match between old and new tables
*/

-- Step 1: Create backup
CREATE TABLE IF NOT EXISTS weekly_menu_plans_backup_final AS 
SELECT * FROM weekly_menu_plans;

-- Step 2: Insert pivoted data into menu_recipes
INSERT INTO menu_recipes (
  menu_id,
  meal_plan_id,
  lunes_desayuno_recipe_id, lunes_colacion_am_recipe_id, lunes_comida_recipe_id, 
  lunes_colacion_pm_recipe_id, lunes_cena_recipe_id,
  martes_desayuno_recipe_id, martes_colacion_am_recipe_id, martes_comida_recipe_id, 
  martes_colacion_pm_recipe_id, martes_cena_recipe_id,
  miercoles_desayuno_recipe_id, miercoles_colacion_am_recipe_id, miercoles_comida_recipe_id, 
  miercoles_colacion_pm_recipe_id, miercoles_cena_recipe_id,
  jueves_desayuno_recipe_id, jueves_colacion_am_recipe_id, jueves_comida_recipe_id, 
  jueves_colacion_pm_recipe_id, jueves_cena_recipe_id,
  viernes_desayuno_recipe_id, viernes_colacion_am_recipe_id, viernes_comida_recipe_id, 
  viernes_colacion_pm_recipe_id, viernes_cena_recipe_id
)
SELECT 
  menu_id,
  meal_plan_id,
  MAX(CASE WHEN day_of_week = 'Lunes' AND meal_type = 'Desayuno' THEN recipe_id END) as lunes_desayuno_recipe_id,
  MAX(CASE WHEN day_of_week = 'Lunes' AND meal_type = 'Colación AM' THEN recipe_id END) as lunes_colacion_am_recipe_id,
  MAX(CASE WHEN day_of_week = 'Lunes' AND meal_type = 'Comida' THEN recipe_id END) as lunes_comida_recipe_id,
  MAX(CASE WHEN day_of_week = 'Lunes' AND meal_type = 'Colación PM' THEN recipe_id END) as lunes_colacion_pm_recipe_id,
  MAX(CASE WHEN day_of_week = 'Lunes' AND meal_type = 'Cena' THEN recipe_id END) as lunes_cena_recipe_id,
  
  MAX(CASE WHEN day_of_week = 'Martes' AND meal_type = 'Desayuno' THEN recipe_id END) as martes_desayuno_recipe_id,
  MAX(CASE WHEN day_of_week = 'Martes' AND meal_type = 'Colación AM' THEN recipe_id END) as martes_colacion_am_recipe_id,
  MAX(CASE WHEN day_of_week = 'Martes' AND meal_type = 'Comida' THEN recipe_id END) as martes_comida_recipe_id,
  MAX(CASE WHEN day_of_week = 'Martes' AND meal_type = 'Colación PM' THEN recipe_id END) as martes_colacion_pm_recipe_id,
  MAX(CASE WHEN day_of_week = 'Martes' AND meal_type = 'Cena' THEN recipe_id END) as martes_cena_recipe_id,
  
  MAX(CASE WHEN day_of_week = 'Miércoles' AND meal_type = 'Desayuno' THEN recipe_id END) as miercoles_desayuno_recipe_id,
  MAX(CASE WHEN day_of_week = 'Miércoles' AND meal_type = 'Colación AM' THEN recipe_id END) as miercoles_colacion_am_recipe_id,
  MAX(CASE WHEN day_of_week = 'Miércoles' AND meal_type = 'Comida' THEN recipe_id END) as miercoles_comida_recipe_id,
  MAX(CASE WHEN day_of_week = 'Miércoles' AND meal_type = 'Colación PM' THEN recipe_id END) as miercoles_colacion_pm_recipe_id,
  MAX(CASE WHEN day_of_week = 'Miércoles' AND meal_type = 'Cena' THEN recipe_id END) as miercoles_cena_recipe_id,
  
  MAX(CASE WHEN day_of_week = 'Jueves' AND meal_type = 'Desayuno' THEN recipe_id END) as jueves_desayuno_recipe_id,
  MAX(CASE WHEN day_of_week = 'Jueves' AND meal_type = 'Colación AM' THEN recipe_id END) as jueves_colacion_am_recipe_id,
  MAX(CASE WHEN day_of_week = 'Jueves' AND meal_type = 'Comida' THEN recipe_id END) as jueves_comida_recipe_id,
  MAX(CASE WHEN day_of_week = 'Jueves' AND meal_type = 'Colación PM' THEN recipe_id END) as jueves_colacion_pm_recipe_id,
  MAX(CASE WHEN day_of_week = 'Jueves' AND meal_type = 'Cena' THEN recipe_id END) as jueves_cena_recipe_id,
  
  MAX(CASE WHEN day_of_week = 'Viernes' AND meal_type = 'Desayuno' THEN recipe_id END) as viernes_desayuno_recipe_id,
  MAX(CASE WHEN day_of_week = 'Viernes' AND meal_type = 'Colación AM' THEN recipe_id END) as viernes_colacion_am_recipe_id,
  MAX(CASE WHEN day_of_week = 'Viernes' AND meal_type = 'Comida' THEN recipe_id END) as viernes_comida_recipe_id,
  MAX(CASE WHEN day_of_week = 'Viernes' AND meal_type = 'Colación PM' THEN recipe_id END) as viernes_colacion_pm_recipe_id,
  MAX(CASE WHEN day_of_week = 'Viernes' AND meal_type = 'Cena' THEN recipe_id END) as viernes_cena_recipe_id
FROM weekly_menu_plans
GROUP BY menu_id, meal_plan_id;

-- Step 3: Validation report
DO $$
DECLARE
  old_row_count integer;
  new_row_count integer;
  old_recipe_count integer;
  new_recipe_count integer;
  expected_row_count integer;
BEGIN
  -- Count rows in old table
  SELECT COUNT(*) INTO old_row_count FROM weekly_menu_plans;
  
  -- Count rows in new table
  SELECT COUNT(*) INTO new_row_count FROM menu_recipes;
  
  -- Count unique menu/meal_plan combinations (expected rows in new table)
  SELECT COUNT(DISTINCT (menu_id, meal_plan_id)) INTO expected_row_count 
  FROM weekly_menu_plans;
  
  -- Count recipe assignments in old table
  SELECT COUNT(*) INTO old_recipe_count 
  FROM weekly_menu_plans 
  WHERE recipe_id IS NOT NULL;
  
  -- Count recipe assignments in new table (sum of non-null recipe columns)
  SELECT 
    (COUNT(lunes_desayuno_recipe_id) + COUNT(lunes_colacion_am_recipe_id) + COUNT(lunes_comida_recipe_id) + 
     COUNT(lunes_colacion_pm_recipe_id) + COUNT(lunes_cena_recipe_id) +
     COUNT(martes_desayuno_recipe_id) + COUNT(martes_colacion_am_recipe_id) + COUNT(martes_comida_recipe_id) + 
     COUNT(martes_colacion_pm_recipe_id) + COUNT(martes_cena_recipe_id) +
     COUNT(miercoles_desayuno_recipe_id) + COUNT(miercoles_colacion_am_recipe_id) + COUNT(miercoles_comida_recipe_id) + 
     COUNT(miercoles_colacion_pm_recipe_id) + COUNT(miercoles_cena_recipe_id) +
     COUNT(jueves_desayuno_recipe_id) + COUNT(jueves_colacion_am_recipe_id) + COUNT(jueves_comida_recipe_id) + 
     COUNT(jueves_colacion_pm_recipe_id) + COUNT(jueves_cena_recipe_id) +
     COUNT(viernes_desayuno_recipe_id) + COUNT(viernes_colacion_am_recipe_id) + COUNT(viernes_comida_recipe_id) + 
     COUNT(viernes_colacion_pm_recipe_id) + COUNT(viernes_cena_recipe_id))
  INTO new_recipe_count
  FROM menu_recipes;
  
  -- Log results
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Menu Recipes Migration Validation Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Source table (weekly_menu_plans):';
  RAISE NOTICE '  Total rows: %', old_row_count;
  RAISE NOTICE '  Recipe assignments: %', old_recipe_count;
  RAISE NOTICE '  Unique menu/meal_plan combinations: %', expected_row_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Target table (menu_recipes):';
  RAISE NOTICE '  Total rows: %', new_row_count;
  RAISE NOTICE '  Recipe assignments: %', new_recipe_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Validation Results:';
  RAISE NOTICE '  Row count match: %', CASE WHEN new_row_count = expected_row_count THEN '✓ YES' ELSE '✗ NO - MISMATCH!' END;
  RAISE NOTICE '  Recipe count match: %', CASE WHEN old_recipe_count = new_recipe_count THEN '✓ YES' ELSE '✗ NO - MISMATCH!' END;
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF new_row_count != expected_row_count THEN
    RAISE WARNING 'Row counts do not match! Expected % rows but got %. Review migration logic.', expected_row_count, new_row_count;
  END IF;
  
  IF old_recipe_count != new_recipe_count THEN
    RAISE WARNING 'Recipe assignment counts do not match! Source has % recipes but target has %. Review migration logic.', old_recipe_count, new_recipe_count;
  END IF;
  
  IF new_row_count = expected_row_count AND old_recipe_count = new_recipe_count THEN
    RAISE NOTICE 'Migration completed successfully! All data validated.';
  END IF;
END $$;
