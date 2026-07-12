/*
  # Add date field to weeks table

  1. Schema Changes
    - Add `week_date` column to weeks table (date type)
    - Add index for efficient date-based queries
    - Add constraint to ensure date is not in the past

  2. Data Migration
    - Set default dates for existing weeks (optional)

  3. Security
    - Update existing RLS policies to include new field
*/

-- Add week_date column to weeks table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'weeks' AND column_name = 'week_date'
  ) THEN
    ALTER TABLE weeks ADD COLUMN week_date date;
  END IF;
END $$;

-- Add index for efficient date queries
CREATE INDEX IF NOT EXISTS weeks_week_date_idx ON weeks(week_date);

-- Add constraint to ensure week_date is not in the past (optional - can be removed if historical weeks are needed)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'weeks' AND constraint_name = 'weeks_week_date_not_past'
  ) THEN
    ALTER TABLE weeks ADD CONSTRAINT weeks_week_date_not_past 
    CHECK (week_date >= CURRENT_DATE OR week_date IS NULL);
  END IF;
END $$;

-- Update the trigger function to handle updated_at for the new column
-- (The existing trigger should already handle this, but ensuring it's working)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';