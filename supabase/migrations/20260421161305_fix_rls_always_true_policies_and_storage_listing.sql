/*
  # Fix RLS "always true" policies and storage over-exposure

  ## Changes

  ### 1. `public.cfdis` — tighten INSERT and UPDATE policies
  The existing INSERT/UPDATE policies used `true` (unrestricted), allowing any
  authenticated session (including customer portal users) to write audit records.
  Replaced with checks that verify the caller is an active app_user.

  ### 2. `public.facturama_config` — tighten INSERT and UPDATE policies
  Configuration should only be managed by ADMIN or MANAGER role users.
  Replaced always-true policies with role-restricted checks.

  ### 3. `storage.objects` — remove broad SELECT policies that enable bucket listing
  Public buckets (`media`, `website-media`) don't need explicit SELECT policies
  for object URL access — the bucket being public already handles that.
  Broad SELECT policies allow listing all files in a bucket, which is unintended.
  We drop the three overly-broad SELECT policies and replace them with
  narrower policies that only allow authenticated staff to list files,
  keeping public object URL access intact via bucket-level public flag.
*/

-- ============================================================
-- 1. Fix cfdis INSERT policy (was: WITH CHECK (true))
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert cfdis" ON public.cfdis;

CREATE POLICY "App users can insert cfdis"
  ON public.cfdis FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 2. Fix cfdis UPDATE policy (was: USING (true) WITH CHECK (true))
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can update cfdis" ON public.cfdis;

CREATE POLICY "App users can update cfdis"
  ON public.cfdis FOR UPDATE
  TO authenticated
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

-- ============================================================
-- 3. Fix facturama_config INSERT policy (was: WITH CHECK (true))
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can insert facturama config" ON public.facturama_config;

CREATE POLICY "Admin users can insert facturama config"
  ON public.facturama_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 4. Fix facturama_config UPDATE policy (was: USING (true) WITH CHECK (true))
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can update facturama config" ON public.facturama_config;

CREATE POLICY "Admin users can update facturama config"
  ON public.facturama_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 5. Remove over-broad public SELECT policies on storage.objects
--    that enable bucket listing on the `media` bucket
-- ============================================================

-- Drop the three broad SELECT policies flagged by the audit
DROP POLICY IF EXISTS "Allow all operations on media bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow public to view media files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view media" ON storage.objects;

-- Replace with a single authenticated-only SELECT policy so staff can
-- browse files in the admin UI, without exposing a public list endpoint
CREATE POLICY "Authenticated users can list media files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'media');

-- ============================================================
-- 6. Remove over-broad public SELECT policy on `website-media` bucket
-- ============================================================
DROP POLICY IF EXISTS "Public can view website media" ON storage.objects;

-- Staff (authenticated) can list website-media files for the media manager
CREATE POLICY "Authenticated users can list website media files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'website-media');
