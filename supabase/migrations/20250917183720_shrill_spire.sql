/*
  # Update delivery zones table - Make neighborhood nullable

  1. Schema Changes
    - Modify `delivery_zones` table
    - Remove NOT NULL constraint from `neighborhood` column
    - Allow NULL values for neighborhood field

  2. Security
    - Maintain existing RLS policies
    - No changes to security configuration

  3. Notes
    - This allows creating delivery zones with only postal code
    - Neighborhood becomes an optional field
*/

-- Remove NOT NULL constraint from neighborhood column
ALTER TABLE delivery_zones 
ALTER COLUMN neighborhood DROP NOT NULL;

-- Update the column to allow empty strings as well (optional)
-- This ensures backward compatibility with existing data
UPDATE delivery_zones 
SET neighborhood = NULL 
WHERE neighborhood = '';