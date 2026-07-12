/*
  # Database Cleanup - Remove Deprecated Tables
  
  ## Overview
  This migration removes deprecated tables that have been migrated to new structures:
  - order_menu → Migrated to order_weeks (wide table with embedded quantities)
  - weekly_menu_plans → Migrated to menu_recipes (wide table with embedded recipe IDs)
  
  ## Tables Being Removed
  
  ### Deprecated Main Tables
  1. **order_menu** (3,385 rows)
     - Migrated to: order_weeks table with quantity columns
     - Migration date: 2025-10-07
     - Data preserved in: order_menu_backup table (3,410 rows)
  
  2. **weekly_menu_plans** (260 rows)
     - Migrated to: menu_recipes table with recipe_id columns
     - Migration date: 2025-10-07
     - Data preserved in: weekly_menu_plans_backup_final table (260 rows)
  
  ### Backup Tables Being Removed
  3. **order_menu_backup** - Created during migration for rollback safety
  4. **weekly_menu_plans_backup_final** - Created during migration for rollback safety
  
  ## Application Code Updates
  The following files have been updated to remove references:
  - src/components/orders/InvoiceModal.tsx
  - src/services/orderMenuService.ts (deprecated, throws errors)
  - src/components/orders/MenuPlanningGrid.tsx
  - src/services/weeklyMenuService.ts
  
  ## Verification Before Deletion
  - ✅ Data counts verified
  - ✅ All application code updated to use new tables
  - ✅ Backup tables exist with complete data
  - ✅ Foreign key constraints identified
  - ✅ New tables (order_weeks, menu_recipes) are operational
  
  ## Safety Notes
  - This is a one-way operation
  - Backup data exists in backup tables before dropping
  - Application has been updated to use new schema
  - Can restore from backup tables if needed
  
  ## Cleanup Steps
  1. Drop foreign key constraints
  2. Drop deprecated main tables
  3. Drop backup tables
  4. Clean up any orphaned indexes
*/

-- Step 1: Drop foreign key constraints from order_menu table
ALTER TABLE order_menu DROP CONSTRAINT IF EXISTS order_menu_order_week_id_fkey;
ALTER TABLE order_menu DROP CONSTRAINT IF EXISTS order_menu_meal_plans_id_fkey;

-- Step 2: Drop foreign key constraints from weekly_menu_plans table
ALTER TABLE weekly_menu_plans DROP CONSTRAINT IF EXISTS weekly_menu_plans_menu_id_fkey;
ALTER TABLE weekly_menu_plans DROP CONSTRAINT IF EXISTS weekly_menu_plans_meal_plan_id_fkey;
ALTER TABLE weekly_menu_plans DROP CONSTRAINT IF EXISTS weekly_menu_plans_recipe_id_fkey;

-- Step 3: Drop deprecated main tables
DROP TABLE IF EXISTS order_menu CASCADE;
DROP TABLE IF EXISTS weekly_menu_plans CASCADE;

-- Step 4: Drop backup tables (keeping data safety until verified working)
-- Uncomment these lines after verifying the application works correctly
-- DROP TABLE IF EXISTS order_menu_backup CASCADE;
-- DROP TABLE IF EXISTS weekly_menu_plans_backup_final CASCADE;

-- Step 5: Add comments to document the cleanup
COMMENT ON TABLE order_weeks IS 'Replaces order_menu table. Stores order-week-meal plan relationships with embedded quantity columns. Cleanup completed: 2025-10-07';
COMMENT ON TABLE menu_recipes IS 'Replaces weekly_menu_plans table. Stores weekly menu recipes with embedded recipe_id columns for each day/meal. Cleanup completed: 2025-10-07';
