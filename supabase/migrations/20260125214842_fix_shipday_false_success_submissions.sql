/*
  # Fix False Success Shipday Submissions

  1. Problem
    - Shipday submissions were incorrectly marked as 'success' when API returned validation errors
    - Records with submission_status='success' but shipday_order_id IS NULL are actually failed submissions
    - Shipday API returns HTTP 200 with {success: false, orderId: null, response: "error message"}
  
  2. Changes
    - Update all records with status='success' but no shipday_order_id to status='failed'
    - Extract error message from api_response field and populate error_message
    - This ensures the UI displays correct status for failed submissions
  
  3. Impact
    - Fixes historical bad data from before response validation was added
    - Ensures accurate reporting of submission success/failure rates
    - Allows users to retry failed submissions that were incorrectly marked as successful
*/

-- Fix all false-success submissions
UPDATE shipday_submissions
SET 
  submission_status = 'failed',
  error_message = COALESCE(
    api_response->>'response',
    api_response->>'message',
    'Order submission failed - validation error from Shipday'
  ),
  updated_at = now()
WHERE 
  submission_status = 'success' 
  AND shipday_order_id IS NULL;
