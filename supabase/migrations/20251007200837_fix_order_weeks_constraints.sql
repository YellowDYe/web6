/*
  # Fix order_weeks Table Constraints and Indexes

  ## Problem
  The table had an incorrect unique constraint `order_weeks_unique_order_week_idx` on 
  `(order_id, week_id)` which prevented an order from having multiple meal plans for 
  the same week. This constraint was causing the error:
  "duplicate key value violates unique constraint order_weeks_unique_order_week_idx"

  ## Solution
  1. Clean up any order_weeks rows with NULL meal_plan_id (data integrity issue)
  2. Drop the incorrect unique constraint on (order_id, week_id)
  3. Create a proper unique constraint on (order_id, week_id, meal_plan_id)
  4. Add composite indexes for query performance
  5. Add CHECK constraint to ensure meal_plan_id is not null going forward

  ## Table Structure
  The order_weeks table represents a many-to-many-to-many relationship:
  - One order can have many weeks
  - One week can be in many orders
  - One order-week combination can have many meal plans
  - Each row is uniquely identified by order_week_id (business key)
  - Each row has a unique id (database primary key)

  ## Important Notes
  - The order_week_id column is a business identifier (e.g., "OW-uuid")
  - Multiple rows can exist with the same order_id and week_id
  - Each combination of (order_id, week_id, meal_plan_id) should be unique
  - All quantity columns store the meal quantities for each day/meal type
*/

-- Step 1: Clean up data - Delete order_weeks with NULL meal_plan_id
-- These are incomplete records that cannot be used properly
DELETE FROM order_weeks WHERE meal_plan_id IS NULL;

-- Step 2: Drop the incorrect unique index that prevents multiple meal plans per order-week
DROP INDEX IF EXISTS order_weeks_unique_order_week_idx;

-- Step 3: Make meal_plan_id NOT NULL at the column level
-- This ensures data integrity going forward
ALTER TABLE order_weeks 
ALTER COLUMN meal_plan_id SET NOT NULL;

-- Step 4: Create a unique constraint on the correct combination
-- This allows multiple meal plans for the same order and week
-- but prevents duplicates of the same order-week-plan combination
CREATE UNIQUE INDEX IF NOT EXISTS order_weeks_unique_combination_idx 
ON order_weeks(order_id, week_id, meal_plan_id);

-- Step 5: Create composite indexes for efficient queries
CREATE INDEX IF NOT EXISTS order_weeks_composite_lookup_idx 
ON order_weeks(order_id, week_id, meal_plan_id);

CREATE INDEX IF NOT EXISTS order_weeks_delivery_lookup_idx 
ON order_weeks(delivery_date, order_id) 
WHERE delivery_date IS NOT NULL;

-- Step 6: Add documentation comments
COMMENT ON TABLE order_weeks IS 'Represents the many-to-many-to-many relationship between orders, weeks, and meal plans. Each row represents a specific meal plan selected for a specific week in an order. An order can have multiple weeks, and each week can have multiple meal plans.';

COMMENT ON COLUMN order_weeks.order_week_id IS 'Unique business identifier for this order week (e.g., OW-uuid). This is separate from the database id column.';

COMMENT ON COLUMN order_weeks.meal_plan_id IS 'The meal plan selected for this order-week combination. Required field. An order can have multiple meal plans for the same week (e.g., different family members with different dietary needs).';