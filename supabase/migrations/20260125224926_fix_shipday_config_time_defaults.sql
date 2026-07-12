/*
  # Fix Shipday Config Time Defaults for Existing Records
  
  1. Purpose
    - Update existing shipday_config records that have NULL time fields
    - Set default pickup time to 19:00:00 (7:00 PM)
    - Set default delivery time to 20:30:00 (8:30 PM)
    
  2. Why This Is Needed
    - The add_shipday_time_configuration migration added columns with DEFAULT values
    - DEFAULT only applies to new inserts, not existing rows
    - Existing config records have NULL for these fields
    - This causes orders to be submitted with incorrect times
    
  3. Changes
    - Update all records where default_pickup_time is NULL
    - Update all records where default_delivery_time is NULL
*/

-- Update existing records that have NULL time fields
UPDATE shipday_config 
SET 
  default_pickup_time = '19:00:00',
  default_delivery_time = '20:30:00'
WHERE 
  default_pickup_time IS NULL 
  OR default_delivery_time IS NULL;
