/*
  # Drop Uber Direct Integration

  ## Summary
  Removes all database tables and objects created for the Uber Direct integration.

  ## Tables Dropped
  - `uber_direct_deliveries` - Stored delivery records linked to orders
  - `uber_direct_config` - Stored Uber Direct API credentials and configuration

  ## Notes
  - `uber_direct_deliveries` is dropped first to avoid foreign key constraint issues
  - Both tables had RLS enabled; dropping them removes all associated policies automatically
  - Any triggers on these tables are also automatically removed on drop
*/

DROP TABLE IF EXISTS uber_direct_deliveries;
DROP TABLE IF EXISTS uber_direct_config;
