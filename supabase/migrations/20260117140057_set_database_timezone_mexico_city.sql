/*
  # Set Database Timezone to Mexico City Time

  ## Overview
  This migration sets the database timezone to America/Mexico_City (UTC-6:00 CST).
  
  ## Why This Change
  - PayPal invoices were showing tomorrow's date when created late at night
  - All application logic operates in Mexico City timezone
  - Database operations (timestamps, date calculations) should align with business timezone
  
  ## Changes Made
  1. Set database timezone to America/Mexico_City
  2. This affects:
     - All timestamp columns (created_at, updated_at, etc.)
     - Date/time functions like now(), current_timestamp
     - Comparison operations involving dates
  
  ## Impact
  - Existing timestamp data remains unchanged (stored as UTC internally)
  - Display and input interpretation now use Mexico City time
  - All new timestamps will be displayed in Mexico City timezone
  
  ## Notes
  - Mexico City timezone is UTC-6:00 (Central Standard Time)
  - This does not affect data storage (still UTC internally)
  - Only affects how timestamps are interpreted and displayed
  - Application code updated to use timezone-aware utilities
*/

-- Set the database timezone to America/Mexico_City
ALTER DATABASE postgres SET timezone TO 'America/Mexico_City';

-- Apply timezone setting for current session
SET timezone TO 'America/Mexico_City';

-- Verify the timezone is set correctly
-- Expected output: America/Mexico_City
SHOW timezone;
