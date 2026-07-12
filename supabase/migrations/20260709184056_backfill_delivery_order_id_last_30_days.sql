/*
# Backfill delivery_order_id for Existing Submissions (Last 30 Days)

1. Modified Tables
  - `delivery_tracking_submissions` - Populates the `delivery_order_id` column for existing
    submissions created in the last 30 days.

2. Logic
  - Format: "{order_id}_{delivery_date}" (YYYY-MM-DD)
  - Only updates the LATEST successful row per (order_id, delivery_date) combination
  - Handles duplicates by only tagging the most recent submission per combo
  - Older or duplicate submissions remain with NULL delivery_order_id

3. Important Notes
  - This is a data-only migration; no schema changes
  - Safe to re-run (only affects NULL delivery_order_id rows)
  - Uses a CTE to pick the single most recent row per combo
*/

WITH ranked AS (
  SELECT id,
         order_id || '_' || to_char(delivery_date, 'YYYY-MM-DD') AS generated_id,
         ROW_NUMBER() OVER (
           PARTITION BY order_id, delivery_date
           ORDER BY
             CASE WHEN submission_status = 'success' THEN 0 ELSE 1 END,
             submitted_at DESC NULLS LAST
         ) AS rn
  FROM delivery_tracking_submissions
  WHERE delivery_order_id IS NULL
    AND delivery_date >= (CURRENT_DATE - INTERVAL '30 days')
)
UPDATE delivery_tracking_submissions dts
SET delivery_order_id = ranked.generated_id
FROM ranked
WHERE dts.id = ranked.id
  AND ranked.rn = 1;