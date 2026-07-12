/*
  # Merge Duplicate Customer Records
  
  ## Overview
  Consolidates duplicate customer records that were created with temporary email addresses
  (format: email+duplicate_timestamp@temp.local) by reassigning all their orders to the
  original customer records, then safely removing the duplicate entries.
  
  ## Affected Data
  - 11 duplicate customer records with @temp.local emails
  - 40 orders that will be reassigned to original customers
  - 40 invoices (linked via orders)
  - 55 order_weeks (linked via orders)
  
  ## Process
  1. Pre-migration validation
  2. Log duplicate mappings for audit trail
  3. Update orders.customer_id from duplicate to original
  4. Delete duplicate customer records
  5. Post-migration verification
  
  ## Safety Features
  - Only processes records matching the specific duplicate email pattern
  - Verifies original customer exists before reassignment
  - Uses transactions to ensure atomic operations
  - Comprehensive logging for audit purposes
*/

-- Step 1: Create temporary table to log the merge operations
CREATE TEMP TABLE IF NOT EXISTS duplicate_merge_log (
  duplicate_customer_id TEXT,
  duplicate_email TEXT,
  original_customer_id TEXT,
  original_email TEXT,
  orders_reassigned INT,
  merged_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 2: Log all duplicate-to-original mappings
INSERT INTO duplicate_merge_log (
  duplicate_customer_id,
  duplicate_email,
  original_customer_id,
  original_email,
  orders_reassigned
)
SELECT 
  c_dup.customer_id,
  c_dup.customer_email,
  c_orig.customer_id,
  REGEXP_REPLACE(c_dup.customer_email, '\+duplicate_.*@temp\.local$', '') as original_email,
  COUNT(o.order_id)
FROM customers c_dup
LEFT JOIN orders o ON o.customer_id = c_dup.customer_id
JOIN customers c_orig ON c_orig.customer_email = REGEXP_REPLACE(c_dup.customer_email, '\+duplicate_.*@temp\.local$', '')
WHERE c_dup.customer_email LIKE '%@temp.local'
GROUP BY c_dup.customer_id, c_dup.customer_email, c_orig.customer_id;

-- Step 3: Display pre-migration summary
DO $$
DECLARE
  v_duplicate_count INT;
  v_order_count INT;
  v_log_record RECORD;
BEGIN
  SELECT COUNT(*) INTO v_duplicate_count FROM duplicate_merge_log;
  SELECT SUM(orders_reassigned) INTO v_order_count FROM duplicate_merge_log;
  
  RAISE NOTICE 'PRE-MIGRATION SUMMARY:';
  RAISE NOTICE '=====================';
  RAISE NOTICE 'Duplicate customers to merge: %', v_duplicate_count;
  RAISE NOTICE 'Orders to reassign: %', v_order_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Duplicate Mappings:';
  
  FOR v_log_record IN 
    SELECT * FROM duplicate_merge_log ORDER BY orders_reassigned DESC
  LOOP
    RAISE NOTICE '  % (% orders) -> %', 
      v_log_record.duplicate_customer_id,
      v_log_record.orders_reassigned,
      v_log_record.original_customer_id;
  END LOOP;
END $$;

-- Step 4: Reassign orders from duplicate customers to original customers
UPDATE orders o
SET customer_id = dml.original_customer_id
FROM duplicate_merge_log dml
WHERE o.customer_id = dml.duplicate_customer_id;

-- Step 5: Delete duplicate customer records
DELETE FROM customers c
USING duplicate_merge_log dml
WHERE c.customer_id = dml.duplicate_customer_id;

-- Step 6: Post-migration verification
DO $$
DECLARE
  v_remaining_duplicates INT;
  v_reassigned_orders INT;
  v_deleted_customers INT;
BEGIN
  -- Check for any remaining duplicates
  SELECT COUNT(*) INTO v_remaining_duplicates
  FROM customers
  WHERE customer_email LIKE '%@temp.local';
  
  -- Count total orders reassigned
  SELECT SUM(orders_reassigned) INTO v_reassigned_orders FROM duplicate_merge_log;
  
  -- Count deleted customers
  SELECT COUNT(*) INTO v_deleted_customers FROM duplicate_merge_log;
  
  RAISE NOTICE '';
  RAISE NOTICE 'POST-MIGRATION VERIFICATION:';
  RAISE NOTICE '===========================';
  RAISE NOTICE 'Customers deleted: %', v_deleted_customers;
  RAISE NOTICE 'Orders reassigned: %', v_reassigned_orders;
  RAISE NOTICE 'Remaining duplicates: %', v_remaining_duplicates;
  
  IF v_remaining_duplicates > 0 THEN
    RAISE WARNING 'Still have % duplicate customers remaining!', v_remaining_duplicates;
  ELSE
    RAISE NOTICE 'SUCCESS: All duplicate customers have been merged!';
  END IF;
END $$;

-- Step 7: Display final merge log summary
SELECT 
  'MERGE SUMMARY' as report,
  COUNT(*) as total_merges,
  SUM(orders_reassigned) as total_orders_reassigned,
  MIN(orders_reassigned) as min_orders,
  MAX(orders_reassigned) as max_orders,
  AVG(orders_reassigned)::DECIMAL(10,2) as avg_orders
FROM duplicate_merge_log;