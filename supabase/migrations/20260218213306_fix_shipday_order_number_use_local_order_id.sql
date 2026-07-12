/*
  # Fix shipday_submissions.shipday_order_number

  ## Problem
  The shipday_order_number column was incorrectly storing Shipday's internal
  orderId (e.g., 43558849) instead of the actual orderNumber that was sent to
  Shipday (e.g., "1185" for order "O1185"). Shipday identifies orders by the
  orderNumber submitted, not by its own internal orderId.

  ## Changes
  - Updates all existing rows in shipday_submissions where shipday_order_number
    does not match the numeric portion of order_id.
  - Extracts the numeric digits from order_id (e.g., "O1185" -> "1185") and
    sets that as the correct shipday_order_number.

  ## Notes
  - Only affects rows with submission_status = 'success' that have a non-null shipday_order_number
  - The shipday_order_id column (the Shipday-internal numeric ID) is left untouched
*/

UPDATE shipday_submissions
SET shipday_order_number = regexp_replace(order_id, '\D', '', 'g')
WHERE submission_status = 'success'
  AND shipday_order_number IS NOT NULL
  AND shipday_order_number != regexp_replace(order_id, '\D', '', 'g');
