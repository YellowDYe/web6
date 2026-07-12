/*
  # Enable RLS on Tables That Have Policies But RLS Disabled

  All of these tables already have RLS policies defined but RLS was never
  enabled on them, meaning the policies were silently ignored and any
  authenticated user could read/write all data.

  Tables enabled:
  - app_users, bank_account_reconciliations, bank_account_transfers
  - cms_media, cooking_steps, delivery_drivers, delivery_options
  - delivery_zones, discounts, email_configuration, employees
  - expense_concepts, expenses, food_containers, incomes
  - ingredient_categories, ingredients, meal_plans, menu_recipes
  - paypal_config, permissions, protein_plans, recipe_ingredients
  - recipe_steps, recipes, role_permissions, suppliers
  - taxes, user_roles, weekly_menus

  Legacy tables (media, pages, modules, settings) get a broad authenticated
  policy to preserve existing functionality while enabling RLS.

  Backup tables get RLS enabled with no policies (complete lockdown).
*/

-- Core admin/operational tables
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_account_reconciliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_account_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cooking_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredient_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paypal_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protein_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_menus ENABLE ROW LEVEL SECURITY;

-- Backup tables - lock them down completely (no public access needed)
ALTER TABLE public.order_menu_backup ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_menu_plans_backup_final ENABLE ROW LEVEL SECURITY;

-- Legacy tables - enable RLS and add broad authenticated policies
-- so existing app functionality is not broken
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'media' AND policyname = 'Authenticated users can manage media'
  ) THEN
    CREATE POLICY "Authenticated users can manage media"
      ON public.media FOR ALL TO authenticated
      USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'pages' AND policyname = 'Authenticated users can manage pages'
  ) THEN
    CREATE POLICY "Authenticated users can manage pages"
      ON public.pages FOR ALL TO authenticated
      USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'modules' AND policyname = 'Authenticated users can manage modules'
  ) THEN
    CREATE POLICY "Authenticated users can manage modules"
      ON public.modules FOR ALL TO authenticated
      USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'settings' AND policyname = 'Authenticated users can manage settings'
  ) THEN
    CREATE POLICY "Authenticated users can manage settings"
      ON public.settings FOR ALL TO authenticated
      USING (true) WITH CHECK (true);
  END IF;
END $$;
