/*
  # Add Family Member Support to Order Weeks

  ## Overview
  This migration adds family member support to the order_weeks table, allowing
  orders to be created for specific family members with their own dietary restrictions.

  ## Changes
  1. New Column
     - `family_member_id` (text, nullable) - Stores the family member ID (e.g., "CUST-0001-2")
     - NULL indicates the order week is for the main customer
  
  2. Indexes
     - Index on family_member_id for improved query performance
  
  3. Constraints
     - Prevent duplicate entries (same order, week, and family member)
  
  ## Important Notes
  - Nullable column maintains backward compatibility with existing orders
  - Existing orders without family_member_id are interpreted as main customer orders
  - Multiple order_weeks can exist for the same order and week with different family_member_id values
  - This enables families to order multiple meal plans for different family members
  
  ## Security
  - Existing RLS policies on order_weeks continue to work
  - Family members are linked to customers, so customer-level RLS applies
*/

-- Add family_member_id column to order_weeks table
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS family_member_id text;

-- Create index for query performance
CREATE INDEX IF NOT EXISTS order_weeks_family_member_id_idx ON order_weeks(family_member_id);

-- Add composite unique constraint to prevent duplicates
-- Note: We allow NULL family_member_id (main customer), so we need to handle this carefully
-- The constraint allows multiple NULLs but prevents duplicate non-NULL values
ALTER TABLE order_weeks DROP CONSTRAINT IF EXISTS order_weeks_order_week_family_unique;
CREATE UNIQUE INDEX IF NOT EXISTS order_weeks_order_week_family_unique 
  ON order_weeks(order_id, week_id, meal_plan_id, COALESCE(family_member_id, ''));

-- Add comment to document the new column
COMMENT ON COLUMN order_weeks.family_member_id IS 'Reference to family member ID. NULL indicates main customer. Format: CUST-XXXX-N where N is family member slot number';
