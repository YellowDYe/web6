-- Delete stale date-based submission records that have been superseded
-- by properly migrated week-based submissions.
-- These are old submissions from before dates were changed and all have
-- a corresponding week-based submission already.
DELETE FROM delivery_tracking_submissions
WHERE submission_status = 'success'
  AND delivery_order_id ~ '_\d{4}-\d{2}-\d{2}';
