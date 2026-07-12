# PayPal Webhook Deployment Guide

## Overview
This document explains how to deploy the PayPal webhook Supabase Edge Function and configure it in your PayPal account.

## Prerequisites
- Supabase account with an active project
- Supabase CLI installed (https://supabase.com/docs/guides/cli)
- PayPal Developer account (https://developer.paypal.com)

## Deployment Steps

### 1. Install Supabase CLI (if not already installed)
```bash
npm install -g supabase
```

### 2. Login to Supabase CLI
```bash
supabase login
```

### 3. Link to Your Supabase Project
```bash
supabase link --project-ref YOUR_PROJECT_REF
```

You can find your project reference in your Supabase dashboard URL:
`https://app.supabase.com/project/YOUR_PROJECT_REF`

### 4. Deploy the Webhook Function
```bash
supabase functions deploy paypal-webhook
```

### 5. Set Environment Variables
The webhook function needs access to your Supabase URL and service role key. These are automatically available as environment variables in Supabase Edge Functions:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

No additional configuration needed!

### 6. Verify Deployment
After deployment, your webhook will be available at:
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/paypal-webhook
```

## PayPal Configuration

### 1. Access PayPal Developer Dashboard
1. Go to https://developer.paypal.com/dashboard/
2. Sign in with your PayPal account

### 2. Create or Select an Application
1. Navigate to "Apps & Credentials"
2. Select the environment (Sandbox or Live)
3. Create a new app or select an existing one

### 3. Configure Webhook
1. In your application settings, scroll to the "Webhooks" section
2. Click "Add Webhook"
3. Enter your webhook URL:
   ```
   https://YOUR_PROJECT_REF.supabase.co/functions/v1/paypal-webhook
   ```
4. Select the following events:
   - `INVOICING.INVOICE.CREATED`
   - `INVOICING.INVOICE.PAID`
   - `INVOICING.INVOICE.CANCELLED`
   - `INVOICING.INVOICE.REFUNDED`
   - `INVOICING.INVOICE.UPDATED`
   - `PAYMENT.CAPTURE.COMPLETED`
5. Click "Save"

### 4. Note Your Webhook ID
PayPal will provide you with a Webhook ID. Keep this for your records.

## Database Migration

Before using the webhook, ensure you've run the database migration:

```bash
supabase db push
```

This will create the `paypal_webhook_logs` table to store webhook events.

## Testing

### 1. Test from PayPal Dashboard
1. Go to your webhook configuration in PayPal
2. Click "Simulate webhook events"
3. Select "INVOICING.INVOICE.CREATED"
4. Click "Send test"

### 2. Check Webhook Logs
You can check the webhook logs in your Supabase database:

```sql
SELECT * FROM paypal_webhook_logs ORDER BY processed_at DESC LIMIT 10;
```

### 3. Monitor Edge Function Logs
```bash
supabase functions logs paypal-webhook
```

Or view them in the Supabase dashboard under "Edge Functions" > "paypal-webhook" > "Logs"

## How It Works

### Webhook Flow
1. PayPal sends an event to your webhook URL when an invoice action occurs
2. The webhook validates the incoming request (headers, signature)
3. Based on the event type, the webhook updates your local database:
   - **INVOICE.CREATED**: Updates invoice with PayPal ID and status
   - **INVOICE.PAID**: Marks invoice as paid and updates order status to "completed"
   - **INVOICE.CANCELLED**: Marks invoice as cancelled and updates order status
   - **INVOICE.REFUNDED**: Marks invoice as refunded
   - **INVOICE.UPDATED**: Syncs status changes
4. All webhook events are logged to `paypal_webhook_logs` table for audit and debugging

### Automatic Order Status Updates
When an invoice is paid via PayPal webhook:
- The invoice status is updated to "paid"
- The associated order status is automatically updated to "completed"
- This ensures your order management stays in sync with payment status

## Troubleshooting

### Webhook Not Receiving Events
1. Verify the webhook URL is correct in PayPal dashboard
2. Check that the function is deployed: `supabase functions list`
3. View function logs for errors: `supabase functions logs paypal-webhook`

### Webhook Returning 400 Bad Request
- This was the original issue - now fixed!
- The webhook now properly handles the full invoice object from PayPal events
- Check the event_data in `paypal_webhook_logs` to see what PayPal is sending

### Database Updates Not Happening
1. Check that the invoice exists in your database with matching `paypal_invoice_id`
2. Verify RLS policies allow the service role to update invoices
3. Check webhook logs table for error messages

### Function Deployment Fails
1. Ensure you're logged in: `supabase login`
2. Ensure you're linked to the project: `supabase link`
3. Check that the function code has no syntax errors
4. Verify your Supabase CLI is up to date: `npm install -g supabase@latest`

## Security Notes

### Signature Verification
The webhook currently does basic header validation. For production, you should implement full signature verification using PayPal's verification endpoint.

To add full verification:
1. Store your webhook ID from PayPal in environment variables
2. Use PayPal's webhook verification API
3. Uncomment and implement the signature verification logic in the webhook handler

### CORS Headers
The webhook includes CORS headers to handle preflight requests. These are necessary for web-based testing but can be restricted in production.

## Monitoring

### Check Webhook Activity
```sql
-- Recent webhook events
SELECT 
  event_type,
  status,
  processed_at,
  error_message
FROM paypal_webhook_logs
ORDER BY processed_at DESC
LIMIT 20;

-- Failed webhooks
SELECT * FROM paypal_webhook_logs
WHERE status = 'error'
ORDER BY processed_at DESC;

-- Event counts by type
SELECT 
  event_type,
  COUNT(*) as count,
  MAX(processed_at) as last_received
FROM paypal_webhook_logs
GROUP BY event_type
ORDER BY count DESC;
```

### Function Metrics
View in Supabase Dashboard:
- Edge Functions > paypal-webhook > Metrics
- Shows invocations, errors, and execution time

## Support

### Useful Links
- [PayPal Webhooks Documentation](https://developer.paypal.com/docs/api-basics/notifications/webhooks/)
- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [PayPal Invoicing API](https://developer.paypal.com/docs/api/invoicing/v2/)

### Common Issues
For additional help, check:
1. Supabase function logs
2. PayPal webhook delivery history in developer dashboard
3. `paypal_webhook_logs` table for detailed error messages
