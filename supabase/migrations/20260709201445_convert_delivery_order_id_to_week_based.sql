-- Convert existing delivery_order_id from date-based format (e.g., O3048_2026-07-06)
-- to week-based format (e.g., O3048_W44) by joining with order_weeks

-- Update delivery_order_id for successful submissions that have a matching order_week
UPDATE delivery_tracking_submissions dts
SET delivery_order_id = dts.order_id || '_' || ow.week_id
FROM order_weeks ow
WHERE dts.delivery_order_id IS NOT NULL
  AND dts.submission_status = 'success'
  AND ow.order_id = dts.order_id
  AND ow.delivery_date::text = dts.delivery_date::text
  AND ow.family_member_id IS NULL;

-- Update delivery_order_id for submissions with family_member_id
-- (format: order_id_week_id_family_member_id)
UPDATE delivery_tracking_submissions dts
SET delivery_order_id = dts.order_id || '_' || ow.week_id || '_' || ow.family_member_id
FROM order_weeks ow
WHERE dts.delivery_order_id IS NOT NULL
  AND dts.submission_status = 'success'
  AND ow.order_id = dts.order_id
  AND ow.delivery_date::text = dts.delivery_date::text
  AND ow.family_member_id IS NOT NULL;
