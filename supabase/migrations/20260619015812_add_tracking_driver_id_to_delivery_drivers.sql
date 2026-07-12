-- Add tracking_driver_id column to delivery_drivers for Delivery Tracking App integration
ALTER TABLE delivery_drivers ADD COLUMN IF NOT EXISTS tracking_driver_id text DEFAULT NULL;

-- Add index for lookups
CREATE INDEX IF NOT EXISTS idx_delivery_drivers_tracking_driver_id ON delivery_drivers(tracking_driver_id) WHERE tracking_driver_id IS NOT NULL;