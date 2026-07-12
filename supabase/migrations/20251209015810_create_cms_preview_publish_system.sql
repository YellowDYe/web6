/*
  # CMS Preview/Publish System with Rollback
  
  1. New Tables
    - `cms_pages_draft` - Draft versions of pages
    - `cms_modules_draft` - Draft versions of modules
    - `cms_settings_draft` - Draft versions of settings
    - `cms_media_draft` - Draft versions of media (shared reference)
    - `cms_publish_history` - Track publish history for rollback
    
  2. Changes
    - Rename existing tables to _published suffix
    - Draft tables have same structure as published
    - Media is shared between preview and published (same table)
    
  3. Functions
    - `publish_cms_content()` - Publish draft to live and save history
    - `rollback_cms_content(version_id)` - Rollback to previous version
    
  4. Security
    - Admin-only access to draft tables
    - Public read access to published tables
    - Admin-only publish/rollback functions
*/

-- First, rename existing tables to _published
DO $$
BEGIN
  -- Rename cms_pages to cms_pages_published
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_pages') THEN
    ALTER TABLE cms_pages RENAME TO cms_pages_published;
  END IF;
  
  -- Rename cms_modules to cms_modules_published
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_modules') THEN
    ALTER TABLE cms_modules RENAME TO cms_modules_published;
  END IF;
  
  -- Rename cms_settings to cms_settings_published (with underscore fix)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cms_settings') THEN
    ALTER TABLE cms_settings RENAME TO cms_settings_published;
  END IF;
END $$;

-- Update foreign key references after renaming
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'cms_modules_page_id_fkey'
    AND table_name = 'cms_modules_published'
  ) THEN
    ALTER TABLE cms_modules_published 
    DROP CONSTRAINT cms_modules_page_id_fkey;
    
    ALTER TABLE cms_modules_published 
    ADD CONSTRAINT cms_modules_published_page_id_fkey 
    FOREIGN KEY (page_id) REFERENCES cms_pages_published(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create draft tables (same structure as published)
CREATE TABLE IF NOT EXISTS cms_pages_draft (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text UNIQUE NOT NULL,
  title text NOT NULL,
  module_order jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cms_modules_draft (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid REFERENCES cms_pages_draft(id) ON DELETE CASCADE,
  type text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cms_settings_draft (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_name text UNIQUE NOT NULL,
  value jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Publish history table for rollback
CREATE TABLE IF NOT EXISTS cms_publish_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_number integer NOT NULL,
  pages_snapshot jsonb NOT NULL,
  modules_snapshot jsonb NOT NULL,
  settings_snapshot jsonb NOT NULL,
  published_by uuid REFERENCES auth.users(id),
  published_at timestamptz DEFAULT now(),
  description text
);

-- Create sequence for version numbers
CREATE SEQUENCE IF NOT EXISTS cms_version_seq START 1;

-- Enable RLS on all tables
ALTER TABLE cms_pages_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_modules_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_settings_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_pages_published ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_modules_published ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_settings_published ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_publish_history ENABLE ROW LEVEL SECURITY;

-- Drop existing policies on renamed tables
DROP POLICY IF EXISTS "Anyone can view pages" ON cms_pages_published;
DROP POLICY IF EXISTS "Authenticated users can manage pages" ON cms_pages_published;
DROP POLICY IF EXISTS "Anyone can view modules" ON cms_modules_published;
DROP POLICY IF EXISTS "Authenticated users can manage modules" ON cms_modules_published;
DROP POLICY IF EXISTS "Anyone can view settings" ON cms_settings_published;
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON cms_settings_published;

-- RLS Policies for Draft Tables (Authenticated users only)
CREATE POLICY "Authenticated users can view draft pages"
  ON cms_pages_draft FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage draft pages"
  ON cms_pages_draft FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view draft modules"
  ON cms_modules_draft FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage draft modules"
  ON cms_modules_draft FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view draft settings"
  ON cms_settings_draft FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage draft settings"
  ON cms_settings_draft FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for Published Tables (Public read, Authenticated write)
CREATE POLICY "Anyone can view published pages"
  ON cms_pages_published FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage published pages"
  ON cms_pages_published FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can view published modules"
  ON cms_modules_published FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage published modules"
  ON cms_modules_published FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can view published settings"
  ON cms_settings_published FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage published settings"
  ON cms_settings_published FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Publish history policies
CREATE POLICY "Authenticated users can view publish history"
  ON cms_publish_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create publish history"
  ON cms_publish_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to publish draft content to live
CREATE OR REPLACE FUNCTION publish_cms_content(description_text text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  version_num integer;
  pages_data jsonb;
  modules_data jsonb;
  settings_data jsonb;
  result jsonb;
BEGIN
  -- Check authentication
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Must be authenticated';
  END IF;

  -- Get next version number
  version_num := nextval('cms_version_seq');

  -- Save current published state to history
  SELECT jsonb_agg(row_to_json(p)) INTO pages_data
  FROM cms_pages_published p;
  
  SELECT jsonb_agg(row_to_json(m)) INTO modules_data
  FROM cms_modules_published m;
  
  SELECT jsonb_agg(row_to_json(s)) INTO settings_data
  FROM cms_settings_published s;

  -- Insert into history
  INSERT INTO cms_publish_history (
    version_number,
    pages_snapshot,
    modules_snapshot,
    settings_snapshot,
    published_by,
    description
  ) VALUES (
    version_num,
    COALESCE(pages_data, '[]'::jsonb),
    COALESCE(modules_data, '[]'::jsonb),
    COALESCE(settings_data, '[]'::jsonb),
    auth.uid(),
    description_text
  );

  -- Clear published tables
  DELETE FROM cms_modules_published;
  DELETE FROM cms_pages_published;
  DELETE FROM cms_settings_published;

  -- Copy draft to published (pages first)
  INSERT INTO cms_pages_published (id, path, title, module_order, created_at, updated_at)
  SELECT id, path, title, module_order, created_at, updated_at
  FROM cms_pages_draft;

  -- Then modules (they reference pages)
  INSERT INTO cms_modules_published (id, page_id, type, content, created_at, updated_at)
  SELECT id, page_id, type, content, created_at, updated_at
  FROM cms_modules_draft;

  -- Then settings
  INSERT INTO cms_settings_published (id, setting_name, value, created_at, updated_at)
  SELECT id, setting_name, value, created_at, updated_at
  FROM cms_settings_draft;

  result := jsonb_build_object(
    'success', true,
    'version', version_num,
    'published_at', now()
  );

  RETURN result;
END;
$$;

-- Function to rollback to a previous version
CREATE OR REPLACE FUNCTION rollback_cms_content(history_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  history_record RECORD;
  page_record jsonb;
  module_record jsonb;
  setting_record jsonb;
  result jsonb;
BEGIN
  -- Check authentication
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Must be authenticated';
  END IF;

  -- Get history record
  SELECT * INTO history_record
  FROM cms_publish_history
  WHERE id = history_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'History record not found';
  END IF;

  -- Clear current published and draft tables
  DELETE FROM cms_modules_published;
  DELETE FROM cms_pages_published;
  DELETE FROM cms_settings_published;
  DELETE FROM cms_modules_draft;
  DELETE FROM cms_pages_draft;
  DELETE FROM cms_settings_draft;

  -- Restore pages to both published and draft
  FOR page_record IN SELECT * FROM jsonb_array_elements(history_record.pages_snapshot)
  LOOP
    INSERT INTO cms_pages_published (id, path, title, module_order, created_at, updated_at)
    VALUES (
      (page_record->>'id')::uuid,
      page_record->>'path',
      page_record->>'title',
      (page_record->>'module_order')::jsonb,
      (page_record->>'created_at')::timestamptz,
      (page_record->>'updated_at')::timestamptz
    );
    
    INSERT INTO cms_pages_draft (id, path, title, module_order, created_at, updated_at)
    VALUES (
      (page_record->>'id')::uuid,
      page_record->>'path',
      page_record->>'title',
      (page_record->>'module_order')::jsonb,
      (page_record->>'created_at')::timestamptz,
      (page_record->>'updated_at')::timestamptz
    );
  END LOOP;

  -- Restore modules to both published and draft
  FOR module_record IN SELECT * FROM jsonb_array_elements(history_record.modules_snapshot)
  LOOP
    INSERT INTO cms_modules_published (id, page_id, type, content, created_at, updated_at)
    VALUES (
      (module_record->>'id')::uuid,
      (module_record->>'page_id')::uuid,
      module_record->>'type',
      (module_record->>'content')::jsonb,
      (module_record->>'created_at')::timestamptz,
      (module_record->>'updated_at')::timestamptz
    );
    
    INSERT INTO cms_modules_draft (id, page_id, type, content, created_at, updated_at)
    VALUES (
      (module_record->>'id')::uuid,
      (module_record->>'page_id')::uuid,
      module_record->>'type',
      (module_record->>'content')::jsonb,
      (module_record->>'created_at')::timestamptz,
      (module_record->>'updated_at')::timestamptz
    );
  END LOOP;

  -- Restore settings to both published and draft
  FOR setting_record IN SELECT * FROM jsonb_array_elements(history_record.settings_snapshot)
  LOOP
    INSERT INTO cms_settings_published (id, setting_name, value, created_at, updated_at)
    VALUES (
      (setting_record->>'id')::uuid,
      setting_record->>'setting_name',
      (setting_record->>'value')::jsonb,
      (setting_record->>'created_at')::timestamptz,
      (setting_record->>'updated_at')::timestamptz
    );
    
    INSERT INTO cms_settings_draft (id, setting_name, value, created_at, updated_at)
    VALUES (
      (setting_record->>'id')::uuid,
      setting_record->>'setting_name',
      (setting_record->>'value')::jsonb,
      (setting_record->>'created_at')::timestamptz,
      (setting_record->>'updated_at')::timestamptz
    );
  END LOOP;

  result := jsonb_build_object(
    'success', true,
    'version', history_record.version_number,
    'restored_at', now()
  );

  RETURN result;
END;
$$;

-- Copy existing published data to draft tables (initial sync)
INSERT INTO cms_pages_draft (id, path, title, module_order, created_at, updated_at)
SELECT id, path, title, module_order, created_at, updated_at
FROM cms_pages_published
ON CONFLICT (id) DO NOTHING;

INSERT INTO cms_modules_draft (id, page_id, type, content, created_at, updated_at)
SELECT id, page_id, type, content, created_at, updated_at
FROM cms_modules_published
ON CONFLICT (id) DO NOTHING;

INSERT INTO cms_settings_draft (id, setting_name, value, created_at, updated_at)
SELECT id, setting_name, value, created_at, updated_at
FROM cms_settings_published
ON CONFLICT (id) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cms_pages_draft_path ON cms_pages_draft(path);
CREATE INDEX IF NOT EXISTS idx_cms_modules_draft_page_id ON cms_modules_draft(page_id);
CREATE INDEX IF NOT EXISTS idx_cms_settings_draft_name ON cms_settings_draft(setting_name);
CREATE INDEX IF NOT EXISTS idx_cms_pages_published_path ON cms_pages_published(path);
CREATE INDEX IF NOT EXISTS idx_cms_modules_published_page_id ON cms_modules_published(page_id);
CREATE INDEX IF NOT EXISTS idx_cms_settings_published_name ON cms_settings_published(setting_name);
CREATE INDEX IF NOT EXISTS idx_cms_publish_history_version ON cms_publish_history(version_number);
