/*
  # Add Shipday Time Configuration Fields

  1. Changes
    - Add `default_pickup_time` column to `shipday_config` table
    - Add `default_delivery_time` column to `shipday_config` table
    
  2. Details
    - Both fields store time in HH:mm:ss format (24-hour time with seconds)
    - Default pickup time: 19:00:00 (7:00 PM)
    - Default delivery time: 20:30:00 (8:30 PM)
    - These defaults can be customized per business needs
    
  3. Purpose
    - Shipday API requires time in HH:mm:ss format (not 12-hour format)
    - Makes pickup and delivery times configurable without code changes
    - Allows businesses to adjust time windows as needed
*/

-- Add pickup time field with default
ALTER TABLE shipday_config 
ADD COLUMN IF NOT EXISTS default_pickup_time TEXT DEFAULT '19:00:00';

-- Add delivery time field with default
ALTER TABLE shipday_config 
ADD COLUMN IF NOT EXISTS default_delivery_time TEXT DEFAULT '20:30:00';

-- Add comments for documentation
COMMENT ON COLUMN shipday_config.default_pickup_time IS 'Expected pickup time in HH:mm:ss format (24-hour). Example: 19:00:00 for 7:00 PM';
COMMENT ON COLUMN shipday_config.default_delivery_time IS 'Expected delivery time in HH:mm:ss format (24-hour). Example: 20:30:00 for 8:30 PM';