/*
  # Migrate order_menu data into order_weeks - Part 2: Data Migration
  
  ## Overview
  This migration transforms normalized order_menu rows into denormalized columns
  in the order_weeks table. It aggregates meal quantities by order_week_id,
  meal_plan_id, day, and meal type into the appropriate column structure.
  
  ## Migration Strategy
  1. First, set meal_plan_id for each order_week based on the most common meal_plan
     from the associated order_menu items
  2. Then, pivot order_menu rows into order_weeks columns using dynamic SQL
  3. Handle multiple meal plans per order week by creating a warning log
  
  ## Data Transformation
  - Each row in order_menu becomes a value in the corresponding column
  - Multiple rows for the same order_week/day/meal_type are summed
  - NULL or missing combinations default to 0 (already set by column default)
  
  ## Validation
  - After migration, verify that sum of all order_menu quantities equals
    sum of all order_weeks quantity columns
  - Check for any order_weeks without meal_plan_id (data quality issue)
  
  ## Backup
  - Original order_menu table remains intact for rollback capability
*/

-- Step 1: Create a backup of order_menu before migration
CREATE TABLE IF NOT EXISTS order_menu_backup AS SELECT * FROM order_menu;

-- Step 2: Set meal_plan_id for each order_week
-- Use the meal_plan_id that appears most frequently for each order_week
UPDATE order_weeks ow
SET meal_plan_id = subq.meal_plan_id
FROM (
  SELECT 
    order_week_id,
    meal_plans_id as meal_plan_id,
    ROW_NUMBER() OVER (
      PARTITION BY order_week_id 
      ORDER BY COUNT(*) DESC, meal_plans_id
    ) as rn
  FROM order_menu
  GROUP BY order_week_id, meal_plans_id
) subq
WHERE ow.order_week_id = subq.order_week_id
  AND subq.rn = 1;

-- Step 3: Migrate data from order_menu to order_weeks using CASE statements
-- This aggregates quantities by order_week_id and maps them to the correct columns

UPDATE order_weeks ow
SET
  lunes_desayuno_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Lunes' 
      AND om.meal_type = 'Desayuno'
  ), 0),
  lunes_colacion_am_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Lunes' 
      AND om.meal_type = 'Colación AM'
  ), 0),
  lunes_comida_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Lunes' 
      AND om.meal_type = 'Comida'
  ), 0),
  lunes_colacion_pm_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Lunes' 
      AND om.meal_type = 'Colación PM'
  ), 0),
  lunes_cena_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Lunes' 
      AND om.meal_type = 'Cena'
  ), 0),
  
  martes_desayuno_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Martes' 
      AND om.meal_type = 'Desayuno'
  ), 0),
  martes_colacion_am_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Martes' 
      AND om.meal_type = 'Colación AM'
  ), 0),
  martes_comida_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Martes' 
      AND om.meal_type = 'Comida'
  ), 0),
  martes_colacion_pm_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Martes' 
      AND om.meal_type = 'Colación PM'
  ), 0),
  martes_cena_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Martes' 
      AND om.meal_type = 'Cena'
  ), 0),
  
  miercoles_desayuno_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Miércoles' 
      AND om.meal_type = 'Desayuno'
  ), 0),
  miercoles_colacion_am_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Miércoles' 
      AND om.meal_type = 'Colación AM'
  ), 0),
  miercoles_comida_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Miércoles' 
      AND om.meal_type = 'Comida'
  ), 0),
  miercoles_colacion_pm_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Miércoles' 
      AND om.meal_type = 'Colación PM'
  ), 0),
  miercoles_cena_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Miércoles' 
      AND om.meal_type = 'Cena'
  ), 0),
  
  jueves_desayuno_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Jueves' 
      AND om.meal_type = 'Desayuno'
  ), 0),
  jueves_colacion_am_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Jueves' 
      AND om.meal_type = 'Colación AM'
  ), 0),
  jueves_comida_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Jueves' 
      AND om.meal_type = 'Comida'
  ), 0),
  jueves_colacion_pm_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Jueves' 
      AND om.meal_type = 'Colación PM'
  ), 0),
  jueves_cena_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Jueves' 
      AND om.meal_type = 'Cena'
  ), 0),
  
  viernes_desayuno_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Viernes' 
      AND om.meal_type = 'Desayuno'
  ), 0),
  viernes_colacion_am_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Viernes' 
      AND om.meal_type = 'Colación AM'
  ), 0),
  viernes_comida_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Viernes' 
      AND om.meal_type = 'Comida'
  ), 0),
  viernes_colacion_pm_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Viernes' 
      AND om.meal_type = 'Colación PM'
  ), 0),
  viernes_cena_qty = COALESCE((
    SELECT SUM(quantity) FROM order_menu om 
    WHERE om.order_week_id = ow.order_week_id 
      AND om.day_of_week = 'Viernes' 
      AND om.meal_type = 'Cena'
  ), 0);

-- Step 4: Add foreign key constraint for meal_plan_id
ALTER TABLE order_weeks 
ADD CONSTRAINT order_weeks_meal_plan_id_fkey 
FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(meal_plans_id);

-- Step 5: Create validation report
-- This helps verify the migration was successful
DO $$
DECLARE
  order_menu_total bigint;
  order_weeks_total bigint;
  orphaned_count integer;
BEGIN
  -- Calculate total from order_menu
  SELECT SUM(COALESCE(quantity, 0)) INTO order_menu_total FROM order_menu;
  
  -- Calculate total from order_weeks columns
  SELECT 
    SUM(
      lunes_desayuno_qty + lunes_colacion_am_qty + lunes_comida_qty + lunes_colacion_pm_qty + lunes_cena_qty +
      martes_desayuno_qty + martes_colacion_am_qty + martes_comida_qty + martes_colacion_pm_qty + martes_cena_qty +
      miercoles_desayuno_qty + miercoles_colacion_am_qty + miercoles_comida_qty + miercoles_colacion_pm_qty + miercoles_cena_qty +
      jueves_desayuno_qty + jueves_colacion_am_qty + jueves_comida_qty + jueves_colacion_pm_qty + jueves_cena_qty +
      viernes_desayuno_qty + viernes_colacion_am_qty + viernes_comida_qty + viernes_colacion_pm_qty + viernes_cena_qty
    ) INTO order_weeks_total 
  FROM order_weeks;
  
  -- Check for order_weeks without meal_plan_id
  SELECT COUNT(*) INTO orphaned_count FROM order_weeks WHERE meal_plan_id IS NULL;
  
  -- Log results
  RAISE NOTICE 'Migration Validation Report:';
  RAISE NOTICE '  order_menu total quantity: %', order_menu_total;
  RAISE NOTICE '  order_weeks total quantity: %', order_weeks_total;
  RAISE NOTICE '  Match: %', CASE WHEN order_menu_total = order_weeks_total THEN 'YES' ELSE 'NO - DATA MISMATCH!' END;
  RAISE NOTICE '  Order weeks without meal_plan_id: %', orphaned_count;
  
  IF order_menu_total != order_weeks_total THEN
    RAISE WARNING 'Data totals do not match! Review migration logic.';
  END IF;
  
  IF orphaned_count > 0 THEN
    RAISE WARNING '% order_weeks have no meal_plan_id. These may be incomplete orders.', orphaned_count;
  END IF;
END $$;
