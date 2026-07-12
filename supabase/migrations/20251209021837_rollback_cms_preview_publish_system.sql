/*
  # Rollback CMS Preview/Publish System

  ## Overview
  Restores the database to its working state before the preview/publish system
  was added. This migration broke the customer website by renaming tables that
  the frontend code depends on.

  ## Changes
  1. Drop draft tables and history infrastructure
  2. Drop publish/rollback functions
  3. Drop version sequence
  4. Drop new RLS policies
  5. Rename _published tables back to original names
  6. Restore original RLS policies
  7. Restore original foreign key constraints

  ## Reason for Rollback
  The preview/publish migration renamed cms_pages, cms_modules, and cms_settings
  to add "_published" suffix, but the frontend code (cmsApi.ts) still queries
  the original table names, causing the customer website to break.
*/

-- =====================================================
-- Step 1: Drop Draft Tables and History Infrastructure
-- =====================================================

-- Drop draft tables (cascade will drop foreign keys)
DROP TABLE IF EXISTS cms_modules_draft CASCADE;
DROP TABLE IF EXISTS cms_pages_draft CASCADE;
DROP TABLE IF EXISTS cms_settings_draft CASCADE;
DROP TABLE IF EXISTS cms_publish_history CASCADE;

-- Drop version sequence
DROP SEQUENCE IF EXISTS cms_version_seq CASCADE;

-- =====================================================
-- Step 2: Drop Publish/Rollback Functions
-- =====================================================

DROP FUNCTION IF EXISTS publish_cms_content(text);
DROP FUNCTION IF EXISTS rollback_cms_content(uuid);

-- =====================================================
-- Step 3: Drop New RLS Policies on Published Tables
-- =====================================================

-- Drop policies on published tables
DROP POLICY IF EXISTS "Anyone can view published pages" ON cms_pages_published;
DROP POLICY IF EXISTS "Authenticated users can manage published pages" ON cms_pages_published;
DROP POLICY IF EXISTS "Anyone can view published modules" ON cms_modules_published;
DROP POLICY IF EXISTS "Authenticated users can manage published modules" ON cms_modules_published;
DROP POLICY IF EXISTS "Anyone can view published settings" ON cms_settings_published;
DROP POLICY IF EXISTS "Authenticated users can manage published settings" ON cms_settings_published;

-- =====================================================
-- Step 4: Drop Indexes Created for Published Tables
-- =====================================================

DROP INDEX IF EXISTS idx_cms_pages_published_path;
DROP INDEX IF EXISTS idx_cms_modules_published_page_id;
DROP INDEX IF EXISTS idx_cms_settings_published_name;

-- =====================================================
-- Step 5: Rename Published Tables Back to Original Names
-- =====================================================

-- First, drop the foreign key constraint that references the old table name
ALTER TABLE cms_modules_published
DROP CONSTRAINT IF EXISTS cms_modules_published_page_id_fkey;

-- Rename tables back to original names
ALTER TABLE cms_pages_published RENAME TO cms_pages;
ALTER TABLE cms_modules_published RENAME TO cms_modules;
ALTER TABLE cms_settings_published RENAME TO cms_settings;

-- =====================================================
-- Step 6: Restore Original Foreign Key Constraint
-- =====================================================

-- Recreate the foreign key with original constraint name
ALTER TABLE cms_modules
ADD CONSTRAINT cms_modules_page_id_fkey
FOREIGN KEY (page_id) REFERENCES cms_pages(id) ON DELETE CASCADE;

-- =====================================================
-- Step 7: Ensure RLS is Enabled on Restored Tables
-- =====================================================

ALTER TABLE cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- Step 8: Recreate Original RLS Policies
-- =====================================================

-- Policies for cms_pages
CREATE POLICY "Anyone can view pages"
  ON cms_pages
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage pages"
  ON cms_pages
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for cms_modules
CREATE POLICY "Anyone can view modules"
  ON cms_modules
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage modules"
  ON cms_modules
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for cms_settings
CREATE POLICY "Anyone can view settings"
  ON cms_settings
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage settings"
  ON cms_settings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- Step 9: Restore Original Indexes
-- =====================================================

-- Recreate indexes with original names
CREATE INDEX IF NOT EXISTS idx_cms_pages_path ON cms_pages(path);
CREATE INDEX IF NOT EXISTS idx_cms_modules_page_id ON cms_modules(page_id);
CREATE INDEX IF NOT EXISTS idx_cms_settings_name ON cms_settings(setting_name);

-- =====================================================
-- Step 10: Verify Tables Exist
-- =====================================================

DO $$
BEGIN
  -- Verify cms_pages exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_pages') THEN
    RAISE EXCEPTION 'ROLLBACK FAILED: cms_pages table does not exist';
  END IF;

  -- Verify cms_modules exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_modules') THEN
    RAISE EXCEPTION 'ROLLBACK FAILED: cms_modules table does not exist';
  END IF;

  -- Verify cms_settings exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_settings') THEN
    RAISE EXCEPTION 'ROLLBACK FAILED: cms_settings table does not exist';
  END IF;

  -- Verify published tables don't exist
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_pages_published') THEN
    RAISE EXCEPTION 'ROLLBACK FAILED: cms_pages_published table still exists';
  END IF;

  -- Verify draft tables don't exist
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_pages_draft') THEN
    RAISE EXCEPTION 'ROLLBACK FAILED: cms_pages_draft table still exists';
  END IF;

  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'CMS Preview/Publish System Rollback Complete!';
  RAISE NOTICE '=======================================================';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Removed draft tables (cms_*_draft)';
  RAISE NOTICE '  ✓ Removed publish history table';
  RAISE NOTICE '  ✓ Removed publish/rollback functions';
  RAISE NOTICE '  ✓ Renamed tables back to original names:';
  RAISE NOTICE '    - cms_pages_published → cms_pages';
  RAISE NOTICE '    - cms_modules_published → cms_modules';
  RAISE NOTICE '    - cms_settings_published → cms_settings';
  RAISE NOTICE '  ✓ Restored original RLS policies';
  RAISE NOTICE '  ✓ Restored original foreign key constraints';
  RAISE NOTICE '';
  RAISE NOTICE 'Customer website should now work correctly!';
  RAISE NOTICE '=======================================================';
END $$;
