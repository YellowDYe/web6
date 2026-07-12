-- Create table for PayPal webhook logs
CREATE TABLE IF NOT EXISTS paypal_webhook_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL UNIQUE,
  event_type text NOT NULL,
  event_data jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'success',
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS paypal_webhook_logs_event_type_idx ON paypal_webhook_logs(event_type);
CREATE INDEX IF NOT EXISTS paypal_webhook_logs_processed_at_idx ON paypal_webhook_logs(processed_at);
CREATE INDEX IF NOT EXISTS paypal_webhook_logs_status_idx ON paypal_webhook_logs(status);

-- Enable RLS
ALTER TABLE paypal_webhook_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to view logs
CREATE POLICY "Authenticated users can view webhook logs"
  ON paypal_webhook_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

-- Add comment
COMMENT ON TABLE paypal_webhook_logs IS 'Logs all PayPal webhook events for debugging and audit purposes';
