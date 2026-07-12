-- Fix orphan delivery_order_ids that weren't migrated because their delivery_date
-- no longer matches order_weeks (dates were changed after submission).
-- Strategy: For orders with only one week_id, assign the orphan to that week.
-- For multi-week orders, match by sequence position (rank by date).

-- Step 1: Fix single-week orders (orphan gets the only week_id available)
WITH single_week_orders AS (
  SELECT ow.order_id, MIN(ow.week_id) as week_id
  FROM order_weeks ow
  GROUP BY ow.order_id
  HAVING COUNT(*) = 1
),
orphans AS (
  SELECT dts.id, dts.order_id, dts.delivery_order_id
  FROM delivery_tracking_submissions dts
  WHERE dts.submission_status = 'success'
    AND dts.delivery_order_id LIKE '%_20%'
)
UPDATE delivery_tracking_submissions dts
SET delivery_order_id = o.order_id || '_' || sw.week_id
FROM orphans o
JOIN single_week_orders sw ON sw.order_id = o.order_id
WHERE dts.id = o.id
  AND NOT EXISTS (
    SELECT 1 FROM delivery_tracking_submissions existing
    WHERE existing.delivery_order_id = o.order_id || '_' || sw.week_id
      AND existing.id != dts.id
  );

-- Step 2: For multi-week orders with orphan submissions,
-- match them to the unmatched week with the lowest week_id
-- (these are date-change scenarios where W44 had delivery_date 2026-07-05 -> 2026-07-06)
WITH already_migrated AS (
  SELECT delivery_order_id
  FROM delivery_tracking_submissions
  WHERE submission_status = 'success'
    AND delivery_order_id LIKE '%_W%'
),
orphans AS (
  SELECT dts.id, dts.order_id, dts.delivery_date,
    ROW_NUMBER() OVER (PARTITION BY dts.order_id ORDER BY dts.delivery_date, dts.id) as rn
  FROM delivery_tracking_submissions dts
  WHERE dts.submission_status = 'success'
    AND dts.delivery_order_id LIKE '%_20%'
),
available_weeks AS (
  SELECT ow.order_id, ow.week_id,
    ROW_NUMBER() OVER (PARTITION BY ow.order_id ORDER BY ow.week_id) as rn
  FROM order_weeks ow
  WHERE NOT EXISTS (
    SELECT 1 FROM already_migrated am
    WHERE am.delivery_order_id = ow.order_id || '_' || ow.week_id
  )
  AND ow.family_member_id IS NULL
)
UPDATE delivery_tracking_submissions dts
SET delivery_order_id = aw.order_id || '_' || aw.week_id
FROM orphans o
JOIN available_weeks aw ON aw.order_id = o.order_id AND aw.rn = o.rn
WHERE dts.id = o.id;
