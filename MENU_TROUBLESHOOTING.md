# Troubleshooting: Weekly Menu Creation Error

## Error Message
```
Error deleting existing plans: Could not find the table 'public.weekly_menu_plans' in the schema cache
```

## What This Error Means

This error occurs when your Supabase database schema is out of sync with the application code. The application has been updated to use a new table structure (`menu_recipes`) but your database may still be referencing the old table structure (`weekly_menu_plans`).

## Quick Fix

A migration has been created to automatically fix this issue. The migration will:
1. Verify that the `menu_recipes` table exists with the correct structure
2. Remove any references to the deprecated `weekly_menu_plans` table
3. Refresh the database schema cache
4. Set up proper constraints and security policies

The migration file is: `supabase/migrations/verify_menu_recipes_table_exists.sql`

## For System Administrators

### Option 1: Apply the Migration (Recommended)

If you have access to the Supabase dashboard or CLI:

1. **Using Supabase Dashboard:**
   - Go to your Supabase project
   - Navigate to Database → Migrations
   - The migration should be automatically applied
   - Refresh your application

2. **Using Supabase CLI:**
   ```bash
   supabase db push
   ```

### Option 2: Manual Verification

You can verify the database state by running this query in the Supabase SQL Editor:

```sql
-- Check if the correct table exists
SELECT
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'menu_recipes')
    THEN 'menu_recipes table exists ✓'
    ELSE 'menu_recipes table MISSING ✗'
  END as menu_recipes_status,
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'weekly_menu_plans')
    THEN 'weekly_menu_plans table exists (SHOULD BE REMOVED) ✗'
    ELSE 'weekly_menu_plans table removed ✓'
  END as weekly_menu_plans_status;
```

Expected result:
- `menu_recipes table exists ✓`
- `weekly_menu_plans table removed ✓`

### Option 3: Force Schema Refresh

If the tables are correct but the error persists, refresh the schema cache:

```sql
-- Refresh schema cache
ANALYZE menu_recipes;
ANALYZE weekly_menus;
```

## For Developers

### Understanding the Migration

The application underwent a database schema migration to improve performance:

**Old Structure (Normalized):**
- Table: `weekly_menu_plans`
- Multiple rows per menu (one row per day + meal type + recipe combination)
- More database queries needed to load a complete menu

**New Structure (Wide Table):**
- Table: `menu_recipes`
- One row per menu + meal plan combination
- 25 columns (5 days × 5 meal types) for recipe assignments
- Faster queries and simpler data model

### Code References

The application code has been updated to use `menu_recipes`:
- Service: `src/services/weeklyMenuService.ts`
- Component: `src/components/weeklyMenus/MenuForm.tsx`
- Types: `src/types/menuRecipes.ts`

### Error Handling

Enhanced error messages have been added to guide users:
- Spanish: "Error de base de datos: La tabla de menús semanales necesita ser actualizada..."
- Provides clear action: Contact system administrator to run pending migrations

## Common Scenarios

### Scenario 1: Fresh Installation
- The migration will create the `menu_recipes` table automatically
- No action needed

### Scenario 2: Existing Installation
- The migration will verify the table structure
- If `weekly_menu_plans` still exists, it will be removed
- Existing data in `menu_recipes` is preserved

### Scenario 3: Multiple Environments
- Each environment (dev, staging, production) needs the migration applied
- Check each Supabase project separately

## Verification Steps

After applying the fix:

1. **Clear Browser Cache**
   - Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)

2. **Test Menu Creation**
   - Navigate to: Menús → Menú Semanal → Crear Menú Semanal
   - Create a test menu
   - Assign some recipes
   - Save the menu
   - Verify it appears in the menu list

3. **Test Menu Editing**
   - Open an existing menu
   - Modify recipe assignments
   - Save changes
   - Verify changes are persisted

## Still Having Issues?

If you continue to see this error after applying the migration:

1. Check the browser console for detailed error messages
2. Verify your Supabase project URL and API keys are correct
3. Ensure you're connected to the correct Supabase project
4. Check the Supabase logs for any migration errors
5. Contact support with the full error message and browser console logs

## Technical Details

### Migration History

The schema evolution:
1. `20250812161326_rapid_sun.sql` - Created normalized `weekly_menu_plans` structure
2. `20251007180236_create_menu_recipes_wide_table.sql` - Created new `menu_recipes` wide table
3. `20251007180314_migrate_weekly_menu_plans_to_menu_recipes.sql` - Migrated data from old to new table
4. `20251007203154_cleanup_deprecated_tables.sql` - Removed old `weekly_menu_plans` table
5. `verify_menu_recipes_table_exists.sql` - Verification and fix migration (NEW)

### Table Schema

The `menu_recipes` table structure:
- Primary key: `id` (UUID)
- Foreign keys: `menu_id` → `weekly_menus.menu_id`, `meal_plan_id` → `meal_plans.meal_plans_id`
- 25 nullable recipe_id columns (one for each day/meal combination)
- Unique constraint: `(menu_id, meal_plan_id)`
- RLS enabled with policy for authenticated users
- Automatic `updated_at` timestamp trigger

## Support

For additional help:
- Check the project README
- Review the MIGRATION_STATUS.md file
- Contact the development team
