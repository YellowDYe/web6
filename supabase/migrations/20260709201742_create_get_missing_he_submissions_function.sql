-- Function to find order_weeks that should have a submission in Hola Entregas
-- but don't yet. Only includes orders that already have at least one successful submission
-- (indicating they were meant to be tracked in HE).
CREATE OR REPLACE FUNCTION get_missing_he_submissions(min_date text)
RETURNS TABLE(
  order_id text,
  week_id text,
  delivery_date text,
  family_member_id text
) LANGUAGE sql STABLE AS $$
  SELECT 
    ow.order_id::text,
    ow.week_id::text,
    ow.delivery_date::text,
    ow.family_member_id::text
  FROM order_weeks ow
  WHERE ow.delivery_date >= min_date::date
    AND NOT EXISTS (
      SELECT 1 FROM delivery_tracking_submissions dts
      WHERE dts.order_id = ow.order_id
        AND dts.delivery_order_id = ow.order_id || '_' || ow.week_id
        AND dts.submission_status = 'success'
    )
    AND EXISTS (
      SELECT 1 FROM delivery_tracking_submissions dts2
      WHERE dts2.order_id = ow.order_id
        AND dts2.submission_status = 'success'
    )
  ORDER BY ow.delivery_date, ow.order_id;
$$;
