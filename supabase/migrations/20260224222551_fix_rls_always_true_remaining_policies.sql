/*
  # Fix Remaining RLS Policy Always True Issues

  ## Summary
  Multiple tables still have RLS policies with `true` conditions, allowing any 
  authenticated (or anon) user unrestricted access. This migration replaces all 
  such policies with proper app_user membership checks.

  ## Tables Fixed

  ### Admin-only tables (require app_user membership)
  - app_users (insert/update/delete always true → app_user check)
  - bank_account_transfers (ALL always true → split with app_user check)
  - cms_media INSERT/UPDATE/DELETE (always true → app_user check)
  - cms_modules INSERT/UPDATE/DELETE (always true → app_user check)
  - cms_pages INSERT/UPDATE/DELETE (always true → app_user check)
  - cms_settings INSERT/UPDATE/DELETE (always true → app_user check)
  - cooking_steps ALL (always true → app_user check)
  - discounts ALL (always true → app_user check)
  - employees ALL (always true → app_user check)
  - incomes INSERT/UPDATE/DELETE (always true → app_user check)
  - media ALL (legacy table → app_user check)
  - modules ALL (legacy table → app_user check)
  - pages ALL (legacy table → app_user check)
  - paypal_config ALL (always true → app_user check)
  - protein_plans ALL (always true → app_user check)
  - recipe_ingredients ALL (always true → app_user check)
  - recipe_steps ALL (always true → app_user check)
  - settings ALL (legacy table → app_user check)
  - stripe_payment_intents INSERT/UPDATE (always true → app_user check)

  ### Special cases
  - customer_email_verifications INSERT/UPDATE (anon+auth true → kept open for verification flow)
  - protein_orders anon INSERT (kept open for public protein order submissions)

  ## Security Notes
  - app_users SELECT policy already has `true` but is intentionally broad for the admin app
  - customer_email_verifications needs to stay open for the public verification flow
  - protein_orders anon INSERT is intentional for public-facing protein shake orders
*/

-- ============================================================
-- APP USERS: Fix INSERT/UPDATE/DELETE (SELECT already true, keep for admin app)
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert app users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can update app users" ON public.app_users;
DROP POLICY IF EXISTS "Authenticated users can delete app users" ON public.app_users;

CREATE POLICY "App users can insert app users"
  ON public.app_users FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users au WHERE au.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update app users"
  ON public.app_users FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users au WHERE au.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users au WHERE au.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete app users"
  ON public.app_users FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users au WHERE au.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- BANK ACCOUNT TRANSFERS: Replace ALL true with split policies
-- ============================================================
DROP POLICY IF EXISTS "Users can manage bank account transfers" ON public.bank_account_transfers;

CREATE POLICY "App users can view bank account transfers"
  ON public.bank_account_transfers FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert bank account transfers"
  ON public.bank_account_transfers FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update bank account transfers"
  ON public.bank_account_transfers FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete bank account transfers"
  ON public.bank_account_transfers FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- CMS MEDIA: Fix INSERT/UPDATE/DELETE always true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert media" ON public.cms_media;
DROP POLICY IF EXISTS "Authenticated users can update media" ON public.cms_media;
DROP POLICY IF EXISTS "Authenticated users can delete media" ON public.cms_media;

CREATE POLICY "App users can insert cms media"
  ON public.cms_media FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update cms media"
  ON public.cms_media FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete cms media"
  ON public.cms_media FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- CMS MODULES: Fix INSERT/UPDATE/DELETE always true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert modules" ON public.cms_modules;
DROP POLICY IF EXISTS "Authenticated users can update modules" ON public.cms_modules;
DROP POLICY IF EXISTS "Authenticated users can delete modules" ON public.cms_modules;

CREATE POLICY "App users can insert cms modules"
  ON public.cms_modules FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update cms modules"
  ON public.cms_modules FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete cms modules"
  ON public.cms_modules FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- CMS PAGES: Fix INSERT/UPDATE/DELETE always true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert pages" ON public.cms_pages;
DROP POLICY IF EXISTS "Authenticated users can update pages" ON public.cms_pages;
DROP POLICY IF EXISTS "Authenticated users can delete pages" ON public.cms_pages;

CREATE POLICY "App users can insert cms pages"
  ON public.cms_pages FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update cms pages"
  ON public.cms_pages FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete cms pages"
  ON public.cms_pages FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- CMS SETTINGS: Fix INSERT/UPDATE/DELETE always true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert settings" ON public.cms_settings;
DROP POLICY IF EXISTS "Authenticated users can update settings" ON public.cms_settings;
DROP POLICY IF EXISTS "Authenticated users can delete settings" ON public.cms_settings;

CREATE POLICY "App users can insert cms settings"
  ON public.cms_settings FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update cms settings"
  ON public.cms_settings FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete cms settings"
  ON public.cms_settings FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- COOKING STEPS: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage cooking steps" ON public.cooking_steps;

CREATE POLICY "App users can view cooking steps"
  ON public.cooking_steps FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert cooking steps"
  ON public.cooking_steps FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update cooking steps"
  ON public.cooking_steps FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete cooking steps"
  ON public.cooking_steps FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- DISCOUNTS: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage discounts" ON public.discounts;

CREATE POLICY "App users can view discounts"
  ON public.discounts FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert discounts"
  ON public.discounts FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update discounts"
  ON public.discounts FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete discounts"
  ON public.discounts FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- EMPLOYEES: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage employees" ON public.employees;

CREATE POLICY "App users can view employees"
  ON public.employees FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert employees"
  ON public.employees FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update employees"
  ON public.employees FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete employees"
  ON public.employees FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- INCOMES: Fix INSERT/UPDATE/DELETE always true (SELECT already exists)
-- ============================================================
DROP POLICY IF EXISTS "Users can insert incomes" ON public.incomes;
DROP POLICY IF EXISTS "Users can update incomes" ON public.incomes;
DROP POLICY IF EXISTS "Users can delete incomes" ON public.incomes;

CREATE POLICY "App users can insert incomes"
  ON public.incomes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update incomes"
  ON public.incomes FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete incomes"
  ON public.incomes FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- MEDIA (legacy table): Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage media" ON public.media;

CREATE POLICY "App users can view media"
  ON public.media FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert media"
  ON public.media FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update media"
  ON public.media FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete media"
  ON public.media FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- MODULES (legacy table): Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage modules" ON public.modules;

CREATE POLICY "App users can view modules"
  ON public.modules FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert modules"
  ON public.modules FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update modules"
  ON public.modules FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete modules"
  ON public.modules FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- PAGES (legacy table): Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage pages" ON public.pages;

CREATE POLICY "App users can view pages"
  ON public.pages FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert pages"
  ON public.pages FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update pages"
  ON public.pages FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete pages"
  ON public.pages FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- PAYPAL CONFIG: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage paypal config" ON public.paypal_config;

CREATE POLICY "App users can view paypal config"
  ON public.paypal_config FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert paypal config"
  ON public.paypal_config FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update paypal config"
  ON public.paypal_config FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete paypal config"
  ON public.paypal_config FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- PROTEIN PLANS: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage protein plans" ON public.protein_plans;

CREATE POLICY "App users can view protein plans"
  ON public.protein_plans FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert protein plans"
  ON public.protein_plans FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update protein plans"
  ON public.protein_plans FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete protein plans"
  ON public.protein_plans FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- RECIPE INGREDIENTS: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage recipe ingredients" ON public.recipe_ingredients;

CREATE POLICY "App users can view recipe ingredients"
  ON public.recipe_ingredients FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert recipe ingredients"
  ON public.recipe_ingredients FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update recipe ingredients"
  ON public.recipe_ingredients FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete recipe ingredients"
  ON public.recipe_ingredients FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- RECIPE STEPS: Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Users can manage recipe steps" ON public.recipe_steps;

CREATE POLICY "App users can view recipe steps"
  ON public.recipe_steps FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert recipe steps"
  ON public.recipe_steps FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update recipe steps"
  ON public.recipe_steps FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete recipe steps"
  ON public.recipe_steps FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- SETTINGS (legacy table): Replace ALL true
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON public.settings;

CREATE POLICY "App users can view settings"
  ON public.settings FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert settings"
  ON public.settings FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update settings"
  ON public.settings FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete settings"
  ON public.settings FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- STRIPE PAYMENT INTENTS: Fix INSERT/UPDATE always true
-- ============================================================
DROP POLICY IF EXISTS "Admin users can insert payment intents" ON public.stripe_payment_intents;
DROP POLICY IF EXISTS "Admin users can update payment intents" ON public.stripe_payment_intents;

CREATE POLICY "App users can insert payment intents"
  ON public.stripe_payment_intents FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()) AND app_users.is_active = true)
  );

CREATE POLICY "App users can update payment intents"
  ON public.stripe_payment_intents FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()) AND app_users.is_active = true)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.app_users WHERE app_users.auth_user_id = (SELECT auth.uid()) AND app_users.is_active = true)
  );
