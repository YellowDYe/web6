-- ============================================================
-- Fix RLS "always true" policies on multiple tables
-- Replace USING(true) / WITH CHECK(true) with role-based checks
-- ============================================================

-- Helper: check if current user is any active staff member
-- Pattern: EXISTS (SELECT 1 FROM app_users WHERE app_users.auth_user_id = (SELECT auth.uid()) AND app_users.is_active = true)

-- ============================================================
-- 1. customer_associations - restrict to active staff
-- ============================================================
DROP POLICY IF EXISTS "delete_customer_associations" ON public.customer_associations;
DROP POLICY IF EXISTS "insert_customer_associations" ON public.customer_associations;
DROP POLICY IF EXISTS "update_customer_associations" ON public.customer_associations;

CREATE POLICY "delete_customer_associations" ON public.customer_associations
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "insert_customer_associations" ON public.customer_associations
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "update_customer_associations" ON public.customer_associations
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

-- ============================================================
-- 2. delivery_routes - restrict to active staff
-- ============================================================
DROP POLICY IF EXISTS "delete_delivery_routes" ON public.delivery_routes;
DROP POLICY IF EXISTS "insert_delivery_routes" ON public.delivery_routes;
DROP POLICY IF EXISTS "update_delivery_routes" ON public.delivery_routes;

CREATE POLICY "delete_delivery_routes" ON public.delivery_routes
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "insert_delivery_routes" ON public.delivery_routes
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "update_delivery_routes" ON public.delivery_routes
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

-- ============================================================
-- 3. delivery_tracking_config - restrict to ADMIN only
-- ============================================================
DROP POLICY IF EXISTS "delete_delivery_tracking_config" ON public.delivery_tracking_config;
DROP POLICY IF EXISTS "insert_delivery_tracking_config" ON public.delivery_tracking_config;
DROP POLICY IF EXISTS "update_delivery_tracking_config" ON public.delivery_tracking_config;

CREATE POLICY "delete_delivery_tracking_config" ON public.delivery_tracking_config
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

CREATE POLICY "insert_delivery_tracking_config" ON public.delivery_tracking_config
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

CREATE POLICY "update_delivery_tracking_config" ON public.delivery_tracking_config
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

-- ============================================================
-- 4. delivery_tracking_submissions - restrict to active staff
-- ============================================================
DROP POLICY IF EXISTS "delete_delivery_tracking_submissions" ON public.delivery_tracking_submissions;
DROP POLICY IF EXISTS "insert_delivery_tracking_submissions" ON public.delivery_tracking_submissions;
DROP POLICY IF EXISTS "update_delivery_tracking_submissions" ON public.delivery_tracking_submissions;

CREATE POLICY "delete_delivery_tracking_submissions" ON public.delivery_tracking_submissions
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "insert_delivery_tracking_submissions" ON public.delivery_tracking_submissions
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

CREATE POLICY "update_delivery_tracking_submissions" ON public.delivery_tracking_submissions
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.is_active = true
  ));

-- ============================================================
-- 5. IMSS tables - restrict to ADMIN/MANAGER/STAFF
-- ============================================================

-- imss_confronta_detalle
DROP POLICY IF EXISTS "Authenticated users can manage confronta detalle" ON public.imss_confronta_detalle;

CREATE POLICY "staff_select_imss_confronta_detalle" ON public.imss_confronta_detalle
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_insert_imss_confronta_detalle" ON public.imss_confronta_detalle
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_update_imss_confronta_detalle" ON public.imss_confronta_detalle
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_delete_imss_confronta_detalle" ON public.imss_confronta_detalle
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

-- imss_confrontas
DROP POLICY IF EXISTS "Authenticated users can manage confrontas" ON public.imss_confrontas;

CREATE POLICY "staff_select_imss_confrontas" ON public.imss_confrontas
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_insert_imss_confrontas" ON public.imss_confrontas
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_update_imss_confrontas" ON public.imss_confrontas
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_delete_imss_confrontas" ON public.imss_confrontas
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

-- imss_emision_detalle
DROP POLICY IF EXISTS "Authenticated users can manage emision detalle" ON public.imss_emision_detalle;

CREATE POLICY "staff_select_imss_emision_detalle" ON public.imss_emision_detalle
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_insert_imss_emision_detalle" ON public.imss_emision_detalle
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_update_imss_emision_detalle" ON public.imss_emision_detalle
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_delete_imss_emision_detalle" ON public.imss_emision_detalle
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

-- imss_emisiones
DROP POLICY IF EXISTS "Authenticated users can manage emisiones" ON public.imss_emisiones;

CREATE POLICY "staff_select_imss_emisiones" ON public.imss_emisiones
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_insert_imss_emisiones" ON public.imss_emisiones
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_update_imss_emisiones" ON public.imss_emisiones
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_delete_imss_emisiones" ON public.imss_emisiones
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

-- ============================================================
-- 6. manychat_config - restrict to ADMIN only
-- ============================================================
DROP POLICY IF EXISTS "delete_manychat_config" ON public.manychat_config;
DROP POLICY IF EXISTS "insert_manychat_config" ON public.manychat_config;
DROP POLICY IF EXISTS "update_manychat_config" ON public.manychat_config;

CREATE POLICY "delete_manychat_config" ON public.manychat_config
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

CREATE POLICY "insert_manychat_config" ON public.manychat_config
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

CREATE POLICY "update_manychat_config" ON public.manychat_config
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = 'ADMIN'
      AND app_users.is_active = true
  ));

-- ============================================================
-- 7. sua_archivos - restrict to ADMIN/MANAGER/STAFF
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can manage sua archivos" ON public.sua_archivos;

CREATE POLICY "staff_select_sua_archivos" ON public.sua_archivos
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_insert_sua_archivos" ON public.sua_archivos
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_update_sua_archivos" ON public.sua_archivos
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

CREATE POLICY "staff_delete_sua_archivos" ON public.sua_archivos
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.app_users
    WHERE app_users.auth_user_id = (SELECT auth.uid())
      AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
      AND app_users.is_active = true
  ));

-- ============================================================
-- 8. Revoke EXECUTE from anon on SECURITY DEFINER functions
--    that should NOT be callable by anonymous users
-- ============================================================

-- reconcile_account_balance - admin-only financial operation
REVOKE EXECUTE ON FUNCTION public.reconcile_account_balance(text, numeric, numeric, timestamptz) FROM anon;

-- clear_password_change_requirement (uuid variant) - internal admin use
REVOKE EXECUTE ON FUNCTION public.clear_password_change_requirement(uuid) FROM anon;

-- ============================================================
-- 9. Revoke EXECUTE from anon AND authenticated on admin-only
--    SECURITY DEFINER functions, then grant back to authenticated
--    (these functions have internal role checks or are admin-only)
-- ============================================================

-- Admin-only functions: revoke from anon
REVOKE EXECUTE ON FUNCTION public.create_invited_user(text, text, text, text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.find_orphaned_auth_users() FROM anon;
REVOKE EXECUTE ON FUNCTION public.fix_orphaned_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_invitation_system_health() FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_oauth_only_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.link_orphaned_auth_user(text, boolean) FROM anon;

-- Note: check_customer_email_exists and track_password_reset_request
-- intentionally keep anon access as they're used in signup/password-reset flows.
-- clear_password_change_requirement(text) keeps anon access for login flow.