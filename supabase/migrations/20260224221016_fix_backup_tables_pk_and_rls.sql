/*
  # Fix Backup Tables: Add Primary Keys and RLS Policies

  ## Summary
  The two backup tables (order_menu_backup and weekly_menu_plans_backup_final) 
  were created without primary keys and have RLS enabled with no policies.

  ## Changes
  1. Add primary keys to both backup tables using their existing `id` uuid columns
  2. Add restrictive RLS policies so only authenticated app users (admin/manager/staff) 
     can access these archive tables

  ## Tables Modified
  - `public.order_menu_backup` - add PK on id, add admin-only RLS policy
  - `public.weekly_menu_plans_backup_final` - add PK on id, add admin-only RLS policy

  ## Security
  - Both tables already have RLS enabled
  - Policies restrict access to authenticated admin/manager/staff users only
*/

-- Add primary keys to backup tables
ALTER TABLE public.order_menu_backup
  ALTER COLUMN id SET NOT NULL,
  ADD CONSTRAINT order_menu_backup_pkey PRIMARY KEY (id);

ALTER TABLE public.weekly_menu_plans_backup_final
  ALTER COLUMN id SET NOT NULL,
  ADD CONSTRAINT weekly_menu_plans_backup_final_pkey PRIMARY KEY (id);

-- Add RLS policies for order_menu_backup (admin-only access to archive data)
CREATE POLICY "Admin users can view order menu backup"
  ON public.order_menu_backup
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );

-- Add RLS policies for weekly_menu_plans_backup_final (admin-only access to archive data)
CREATE POLICY "Admin users can view weekly menu plans backup"
  ON public.weekly_menu_plans_backup_final
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text])
        AND app_users.is_active = true
    )
  );
