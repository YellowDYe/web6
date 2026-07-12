/*
  # Create CMS Tables

  1. New Tables
    - `cms_pages` - Page definitions with path, title, and module order
      - `id` (uuid, primary key)
      - `path` (text, unique) - URL path like '/', '/about'
      - `title` (text) - Page display title
      - `module_order` (jsonb) - Ordered array of module IDs
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `cms_modules` - Content modules/sections
      - `id` (uuid, primary key)
      - `page_id` (uuid, foreign key to cms_pages)
      - `type` (text) - Component type like 'MainHero', 'MultiCardFeature'
      - `content` (jsonb) - All module-specific data
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `cms_media` - Media library for uploads
      - `id` (uuid, primary key)
      - `url` (text) - Public URL of uploaded asset
      - `alt_text` (text) - Accessibility text
      - `uploaded_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `cms_settings` - Site-wide settings
      - `id` (uuid, primary key)
      - `setting_name` (text, unique) - Setting identifier
      - `value` (jsonb) - Configuration data
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage content
*/

-- Create cms_pages table
CREATE TABLE IF NOT EXISTS cms_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text UNIQUE NOT NULL,
  title text NOT NULL,
  module_order jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create cms_modules table
CREATE TABLE IF NOT EXISTS cms_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid REFERENCES cms_pages(id) ON DELETE CASCADE,
  type text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create cms_media table
CREATE TABLE IF NOT EXISTS cms_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text NOT NULL,
  alt_text text DEFAULT '',
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create cms_settings table
CREATE TABLE IF NOT EXISTS cms_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_name text UNIQUE NOT NULL,
  value jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for cms_pages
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

-- Create policies for cms_modules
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

-- Create policies for cms_media
CREATE POLICY "Anyone can view media"
  ON cms_media
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can upload media"
  ON cms_media
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can manage their media"
  ON cms_media
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create policies for cms_settings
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cms_pages_path ON cms_pages(path);
CREATE INDEX IF NOT EXISTS idx_cms_modules_page_id ON cms_modules(page_id);
CREATE INDEX IF NOT EXISTS idx_cms_media_uploaded_by ON cms_media(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_cms_settings_name ON cms_settings(setting_name);

-- Add update triggers
CREATE TRIGGER update_cms_pages_updated_at
  BEFORE UPDATE ON cms_pages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cms_modules_updated_at
  BEFORE UPDATE ON cms_modules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cms_media_updated_at
  BEFORE UPDATE ON cms_media
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cms_settings_updated_at
  BEFORE UPDATE ON cms_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();