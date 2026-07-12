/*
  # Fix RLS Policy Always True

  ## Summary
  Many admin-only tables have RLS policies using `true` as the condition,
  meaning ANY authenticated user can access them. These should be restricted
  to only authenticated app users (admin/manager/staff).

  Tables that are internal admin-only tables should require the user to be
  an active app_user. Tables that are accessed by both customers and admins
  get appropriate dual conditions.

  ## Tables Fixed
  - account_balances (insert + select always true → app_user check)
  - bank_account_reconciliations (insert + select always true → app_user check)
  - bank_accounts (ALL always true → app_user check)
  - delivery_drivers (ALL always true → app_user check)
  - delivery_options (ALL always true → app_user check)
  - delivery_zones (ALL always true → app_user check)
  - expense_concepts (ALL always true → app_user check)
  - expenses (ALL always true → app_user check)
  - food_containers (ALL always true → app_user check)
  - ingredient_categories (ALL always true → app_user check)
  - ingredients (ALL always true → app_user check)
  - shipday_config (ALL always true → app_user check)
  - shipday_submissions (all ops always true → app_user check)
  - stripe_config (ALL always true → app_user check)
  - suppliers (ALL always true → app_user check)
  - taxes (ALL always true → app_user check)
  - user_invitations (ALL always true → app_user check)
  - protein_orders (various always true → app_user check + anon insert kept)
  - weeks SELECT (already handled, keeping true for all authenticated)
*/

-- ============================================================
-- ACCOUNT BALANCES
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert balance records" ON public.account_balances;
DROP POLICY IF EXISTS "Authenticated users can view balance history" ON public.account_balances;

CREATE POLICY "App users can view balance history"
  ON public.account_balances FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert balance records"
  ON public.account_balances FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- BANK ACCOUNT RECONCILIATIONS
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can create reconciliations" ON public.bank_account_reconciliations;
DROP POLICY IF EXISTS "Users can view all reconciliations" ON public.bank_account_reconciliations;

CREATE POLICY "App users can view reconciliations"
  ON public.bank_account_reconciliations FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can create reconciliations"
  ON public.bank_account_reconciliations FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- BANK ACCOUNTS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage bank accounts" ON public.bank_accounts;

CREATE POLICY "App users can view bank accounts"
  ON public.bank_accounts FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert bank accounts"
  ON public.bank_accounts FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update bank accounts"
  ON public.bank_accounts FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete bank accounts"
  ON public.bank_accounts FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- DELIVERY DRIVERS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage delivery drivers" ON public.delivery_drivers;

CREATE POLICY "App users can view delivery drivers"
  ON public.delivery_drivers FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert delivery drivers"
  ON public.delivery_drivers FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update delivery drivers"
  ON public.delivery_drivers FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete delivery drivers"
  ON public.delivery_drivers FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- DELIVERY OPTIONS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage delivery options" ON public.delivery_options;

CREATE POLICY "App users can view delivery options"
  ON public.delivery_options FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert delivery options"
  ON public.delivery_options FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update delivery options"
  ON public.delivery_options FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete delivery options"
  ON public.delivery_options FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- DELIVERY ZONES
-- ============================================================
DROP POLICY IF EXISTS "Users can manage delivery zones" ON public.delivery_zones;

CREATE POLICY "App users can view delivery zones"
  ON public.delivery_zones FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert delivery zones"
  ON public.delivery_zones FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update delivery zones"
  ON public.delivery_zones FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete delivery zones"
  ON public.delivery_zones FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- EXPENSE CONCEPTS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage expense concepts" ON public.expense_concepts;

CREATE POLICY "App users can view expense concepts"
  ON public.expense_concepts FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert expense concepts"
  ON public.expense_concepts FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update expense concepts"
  ON public.expense_concepts FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete expense concepts"
  ON public.expense_concepts FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- EXPENSES
-- ============================================================
DROP POLICY IF EXISTS "Users can manage expenses" ON public.expenses;

CREATE POLICY "App users can view expenses"
  ON public.expenses FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert expenses"
  ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update expenses"
  ON public.expenses FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete expenses"
  ON public.expenses FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- FOOD CONTAINERS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage food containers" ON public.food_containers;

CREATE POLICY "App users can view food containers"
  ON public.food_containers FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert food containers"
  ON public.food_containers FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update food containers"
  ON public.food_containers FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete food containers"
  ON public.food_containers FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- INGREDIENT CATEGORIES
-- ============================================================
DROP POLICY IF EXISTS "Users can manage ingredient categories" ON public.ingredient_categories;

CREATE POLICY "App users can view ingredient categories"
  ON public.ingredient_categories FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert ingredient categories"
  ON public.ingredient_categories FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update ingredient categories"
  ON public.ingredient_categories FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete ingredient categories"
  ON public.ingredient_categories FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- INGREDIENTS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage ingredients" ON public.ingredients;

CREATE POLICY "App users can view ingredients"
  ON public.ingredients FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert ingredients"
  ON public.ingredients FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update ingredients"
  ON public.ingredients FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete ingredients"
  ON public.ingredients FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- SHIPDAY CONFIG
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage shipday config" ON public.shipday_config;

CREATE POLICY "Admin users can view shipday config"
  ON public.shipday_config FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can insert shipday config"
  ON public.shipday_config FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can update shipday config"
  ON public.shipday_config FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can delete shipday config"
  ON public.shipday_config FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- SHIPDAY SUBMISSIONS
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can view shipday submissions" ON public.shipday_submissions;
DROP POLICY IF EXISTS "Authenticated users can create shipday submissions" ON public.shipday_submissions;
DROP POLICY IF EXISTS "Authenticated users can update shipday submissions" ON public.shipday_submissions;
DROP POLICY IF EXISTS "Authenticated users can delete shipday submissions" ON public.shipday_submissions;

CREATE POLICY "App users can view shipday submissions"
  ON public.shipday_submissions FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can create shipday submissions"
  ON public.shipday_submissions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update shipday submissions"
  ON public.shipday_submissions FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete shipday submissions"
  ON public.shipday_submissions FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- STRIPE CONFIG
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage stripe config" ON public.stripe_config;

CREATE POLICY "Admin users can view stripe config"
  ON public.stripe_config FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can insert stripe config"
  ON public.stripe_config FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can update stripe config"
  ON public.stripe_config FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Admin users can delete stripe config"
  ON public.stripe_config FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- SUPPLIERS
-- ============================================================
DROP POLICY IF EXISTS "Users can manage suppliers" ON public.suppliers;

CREATE POLICY "App users can view suppliers"
  ON public.suppliers FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert suppliers"
  ON public.suppliers FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update suppliers"
  ON public.suppliers FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete suppliers"
  ON public.suppliers FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- TAXES
-- ============================================================
DROP POLICY IF EXISTS "Users can manage taxes" ON public.taxes;

CREATE POLICY "App users can view taxes"
  ON public.taxes FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert taxes"
  ON public.taxes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update taxes"
  ON public.taxes FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete taxes"
  ON public.taxes FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- USER INVITATIONS
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage invitations" ON public.user_invitations;

CREATE POLICY "App users can view invitations"
  ON public.user_invitations FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert invitations"
  ON public.user_invitations FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update invitations"
  ON public.user_invitations FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete invitations"
  ON public.user_invitations FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

-- ============================================================
-- PROTEIN ORDERS: Keep anon insert (for customer signups), fix admin policies
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can select protein orders" ON public.protein_orders;
DROP POLICY IF EXISTS "Authenticated users can insert protein orders" ON public.protein_orders;
DROP POLICY IF EXISTS "Authenticated users can update protein orders" ON public.protein_orders;
DROP POLICY IF EXISTS "Authenticated users can delete protein orders" ON public.protein_orders;

CREATE POLICY "App users can view protein orders"
  ON public.protein_orders FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can insert protein orders"
  ON public.protein_orders FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can update protein orders"
  ON public.protein_orders FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );

CREATE POLICY "App users can delete protein orders"
  ON public.protein_orders FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()))
  );
