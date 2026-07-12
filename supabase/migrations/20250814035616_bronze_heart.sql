/*
  # Move delivery date from orders to order_weeks table

  1. Schema Changes
    - Add `delivery_date` column to `order_weeks` table
    - Remove `delivery_date` column from `orders` table (in future migration)
    - Update indexes and constraints

  2. Data Migration
    - Copy existing delivery dates from orders to order_weeks
    - Handle cases where orders have multiple weeks

  3. Security
    - Maintain existing RLS policies
*/

-- Add delivery_date column to order_weeks table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_weeks' AND column_name = 'delivery_date'
  ) THEN
    ALTER TABLE order_weeks ADD COLUMN delivery_date date;
  END IF;
END $$;

-- Create index for delivery_date in order_weeks
CREATE INDEX IF NOT EXISTS order_weeks_delivery_date_idx ON order_weeks(delivery_date);

-- Migrate existing delivery dates from orders to order_weeks
-- For orders with delivery dates, copy the date to all associated order_weeks
UPDATE order_weeks 
SET delivery_date = orders.delivery_date
FROM orders 
WHERE order_weeks.order_id = orders.order_id 
  AND orders.delivery_date IS NOT NULL 
  AND order_weeks.delivery_date IS NULL;

-- Add comment to the new column
COMMENT ON COLUMN order_weeks.delivery_date IS 'Delivery date for this specific week of the order';