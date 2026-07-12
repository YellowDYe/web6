/*
  # Rollback E-Commerce Migrations 167-170
  
  This migration rolls back all changes made in migrations 167-170:
  
  ## Migration 167 - E-Commerce Core Tables
  Tables to drop:
  - stripe_config
  - customer_carts
  - stripe_payment_intents
  - email_templates
  - order_status_history
  
  Columns to remove from invoices:
  - stripe_payment_intent_id
  
  ## Migrations 168-169 - Add Dates to Weeks
  Columns to remove from weeks:
  - start_date
  - end_date
  
  ## Migration 170 - Advanced E-Commerce Features
  Tables to drop:
  - notification_preferences
  - notification_history
  - reviews
  - review_requests
  
  Columns to remove from orders:
  - delivery_date
  - delivery_time_slot
  - assigned_driver_id
  - delivery_notes
  - priority
  - payment_method
*/

-- Drop tables from migration 170 (Advanced E-Commerce Features)
DROP TABLE IF EXISTS review_requests CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS notification_history CASCADE;
DROP TABLE IF EXISTS notification_preferences CASCADE;

-- Drop tables from migration 167 (E-Commerce Core Tables)
DROP TABLE IF EXISTS order_status_history CASCADE;
DROP TABLE IF EXISTS email_templates CASCADE;
DROP TABLE IF EXISTS stripe_payment_intents CASCADE;
DROP TABLE IF EXISTS customer_carts CASCADE;
DROP TABLE IF EXISTS stripe_config CASCADE;

-- Drop trigger and function from migration 167 if they exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_update_cart_timestamp') THEN
    DROP TRIGGER trigger_update_cart_timestamp ON customer_carts;
  END IF;
END $$;

DROP FUNCTION IF EXISTS update_cart_updated_at();

-- Remove columns added to orders table in migration 170
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'delivery_date') THEN
    ALTER TABLE orders DROP COLUMN delivery_date;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'delivery_time_slot') THEN
    ALTER TABLE orders DROP COLUMN delivery_time_slot;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'assigned_driver_id') THEN
    ALTER TABLE orders DROP COLUMN assigned_driver_id;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'delivery_notes') THEN
    ALTER TABLE orders DROP COLUMN delivery_notes;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'priority') THEN
    ALTER TABLE orders DROP COLUMN priority;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'payment_method') THEN
    ALTER TABLE orders DROP COLUMN payment_method;
  END IF;
END $$;

-- Remove columns added to weeks table in migrations 168-169
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'weeks' AND column_name = 'start_date') THEN
    ALTER TABLE weeks DROP COLUMN start_date;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'weeks' AND column_name = 'end_date') THEN
    ALTER TABLE weeks DROP COLUMN end_date;
  END IF;
END $$;

-- Remove column added to invoices table in migration 167
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoices' AND column_name = 'stripe_payment_intent_id') THEN
    ALTER TABLE invoices DROP COLUMN stripe_payment_intent_id;
  END IF;
END $$;

-- Drop indexes that were created for these features
DROP INDEX IF EXISTS idx_invoices_stripe_payment_intent;
DROP INDEX IF EXISTS idx_weeks_start_date;
DROP INDEX IF EXISTS idx_weeks_date_range;
DROP INDEX IF EXISTS idx_orders_delivery_date;
DROP INDEX IF EXISTS idx_orders_assigned_driver_id;
DROP INDEX IF EXISTS idx_orders_priority;
DROP INDEX IF EXISTS idx_notification_history_customer_id;
DROP INDEX IF EXISTS idx_notification_history_sent_at;
DROP INDEX IF EXISTS idx_reviews_customer_id;
DROP INDEX IF EXISTS idx_reviews_recipe_id;
DROP INDEX IF EXISTS idx_reviews_rating;
DROP INDEX IF EXISTS idx_reviews_created_at;
