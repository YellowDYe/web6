/*
  # Fix Auth RLS Initialization Plan

  Replaces bare auth.uid() calls with (select auth.uid()) in all RLS policies.
  This prevents auth functions from being re-evaluated for every row,
  significantly improving query performance at scale.

  Tables fixed:
  - customers (5 policies)
  - orders (2 policies)
  - order_weeks (2 policies)
  - invoices (2 policies)
  - weeks (1 policy)
  - coupons (4 policies)
  - coupon_usage (4 policies)
  - stripe_payment_intents (1 policy)
  - pending_password_changes (1 policy)
*/

-- ============================================================
-- CUSTOMERS
-- ============================================================
DROP POLICY IF EXISTS "Customers can create own account" ON public.customers;
CREATE POLICY "Customers can create own account"
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = auth_user_id);

DROP POLICY IF EXISTS "Customers can insert own record" ON public.customers;
CREATE POLICY "Customers can insert own record"
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = auth_user_id);

DROP POLICY IF EXISTS "Customers can update own data" ON public.customers;
CREATE POLICY "Customers can update own data"
  ON public.customers FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = auth_user_id)
  WITH CHECK ((SELECT auth.uid()) = auth_user_id);

DROP POLICY IF EXISTS "Customers can view own data" ON public.customers;
CREATE POLICY "Customers can view own data"
  ON public.customers FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = auth_user_id);

DROP POLICY IF EXISTS "Admin users can delete customers" ON public.customers;
CREATE POLICY "Admin users can delete customers"
  ON public.customers FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can insert customers" ON public.customers;
CREATE POLICY "Admin users can insert customers"
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can manage customers" ON public.customers;
CREATE POLICY "Admin users can manage customers"
  ON public.customers FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admin users can view all customers" ON public.customers;
CREATE POLICY "Admin users can view all customers"
  ON public.customers FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDERS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their own orders" ON public.orders;
CREATE POLICY "Customers can view their own orders"
  ON public.orders FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers
      WHERE customers.customer_id = orders.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admin users can manage all orders" ON public.orders;
CREATE POLICY "Admin users can manage all orders"
  ON public.orders FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- ORDER_WEEKS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their order weeks" ON public.order_weeks;
CREATE POLICY "Customers can view their order weeks"
  ON public.order_weeks FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = order_weeks.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admin users can manage all order weeks" ON public.order_weeks;
CREATE POLICY "Admin users can manage all order weeks"
  ON public.order_weeks FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- INVOICES
-- ============================================================
DROP POLICY IF EXISTS "Customers can view their invoices" ON public.invoices;
CREATE POLICY "Customers can view their invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      JOIN public.customers ON customers.customer_id = orders.customer_id
      WHERE orders.order_id = invoices.order_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admin users can manage all invoices" ON public.invoices;
CREATE POLICY "Admin users can manage all invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- WEEKS
-- ============================================================
DROP POLICY IF EXISTS "Admin users can manage all weeks" ON public.weeks;
CREATE POLICY "Admin users can manage all weeks"
  ON public.weeks FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- COUPONS
-- ============================================================
DROP POLICY IF EXISTS "Users with coupons_view permission can view coupons" ON public.coupons;
CREATE POLICY "Users with coupons_view permission can view coupons"
  ON public.coupons FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_view'
    )
  );

DROP POLICY IF EXISTS "Users with coupons_manage permission can insert coupons" ON public.coupons;
CREATE POLICY "Users with coupons_manage permission can insert coupons"
  ON public.coupons FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_manage'
    )
  );

DROP POLICY IF EXISTS "Users with coupons_manage permission can update coupons" ON public.coupons;
CREATE POLICY "Users with coupons_manage permission can update coupons"
  ON public.coupons FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_manage'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_manage'
    )
  );

DROP POLICY IF EXISTS "Users with coupons_manage permission can delete coupons" ON public.coupons;
CREATE POLICY "Users with coupons_manage permission can delete coupons"
  ON public.coupons FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_manage'
    )
  );

-- ============================================================
-- COUPON_USAGE
-- ============================================================
DROP POLICY IF EXISTS "Users with coupons_view permission can view coupon usage" ON public.coupon_usage;
CREATE POLICY "Users with coupons_view permission can view coupon usage"
  ON public.coupon_usage FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'coupons_view'
    )
  );

DROP POLICY IF EXISTS "Users with orders permissions can insert coupon usage" ON public.coupon_usage;
CREATE POLICY "Users with orders permissions can insert coupon usage"
  ON public.coupon_usage FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users au
      JOIN public.role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = (SELECT auth.uid())
        AND au.is_active = true
        AND rp.permission_id = 'orders_create'
    )
  );

DROP POLICY IF EXISTS "Authenticated users can record their coupon usage" ON public.coupon_usage;
CREATE POLICY "Authenticated users can record their coupon usage"
  ON public.coupon_usage FOR INSERT TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT customers.id FROM public.customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Customers can view their own coupon usage" ON public.coupon_usage;
CREATE POLICY "Customers can view their own coupon usage"
  ON public.coupon_usage FOR SELECT TO authenticated
  USING (
    customer_id IN (
      SELECT customers.id FROM public.customers
      WHERE customers.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- STRIPE_PAYMENT_INTENTS
-- ============================================================
DROP POLICY IF EXISTS "Customers can view own payment intents" ON public.stripe_payment_intents;
CREATE POLICY "Customers can view own payment intents"
  ON public.stripe_payment_intents FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers
      WHERE customers.id = stripe_payment_intents.customer_id
        AND customers.auth_user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- PENDING_PASSWORD_CHANGES
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own password change record" ON public.pending_password_changes;
CREATE POLICY "Users can manage own password change record"
  ON public.pending_password_changes FOR ALL TO authenticated
  USING (email = (SELECT current_user))
  WITH CHECK (email = (SELECT current_user));
