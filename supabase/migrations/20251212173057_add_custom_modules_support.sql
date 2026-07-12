/*
  # Add Custom Modules Support

  1. Changes to cms_modules table
    - Add `name` column (text, nullable, unique when not null) for custom module names
    - Add `is_custom` column (boolean, default false) to identify reusable modules
    - Make `page_id` nullable to support custom modules without page association
    - Add index on is_custom for faster queries
    - Add index on name for faster lookups

  2. Notes
    - Custom modules have is_custom = true and page_id = NULL
    - Page-specific modules have is_custom = false and page_id set
    - Custom module names must be unique across all custom modules
*/

-- Add new columns to cms_modules table
ALTER TABLE cms_modules
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS is_custom boolean DEFAULT false;

-- Make page_id nullable for custom modules
ALTER TABLE cms_modules
  ALTER COLUMN page_id DROP NOT NULL;

-- Add unique constraint on name (only when not null)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cms_modules_name_key'
  ) THEN
    ALTER TABLE cms_modules
      ADD CONSTRAINT cms_modules_name_key UNIQUE (name);
  END IF;
END $$;

-- Add check constraint to ensure custom modules have names
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cms_modules_custom_must_have_name'
  ) THEN
    ALTER TABLE cms_modules
      ADD CONSTRAINT cms_modules_custom_must_have_name
      CHECK (
        (is_custom = true AND name IS NOT NULL AND page_id IS NULL) OR
        (is_custom = false AND page_id IS NOT NULL)
      );
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_cms_modules_is_custom
  ON cms_modules(is_custom) WHERE is_custom = true;

CREATE INDEX IF NOT EXISTS idx_cms_modules_name
  ON cms_modules(name) WHERE name IS NOT NULL;

-- Add comment explaining the custom modules feature
COMMENT ON COLUMN cms_modules.name IS 'Unique name for custom/reusable modules. NULL for page-specific modules.';
COMMENT ON COLUMN cms_modules.is_custom IS 'True for reusable custom modules that can be used across multiple pages. False for page-specific modules.';
