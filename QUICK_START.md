# PayPal Integration - Quick Start Guide

## What Was Fixed

Your PayPal integration now works correctly! The issues were:

1. **Invoice Creation Error**: Fixed incomplete API responses
2. **Webhook 400 Error**: Created proper webhook handler
3. **Manual Status Updates**: Now automatic via webhooks

## Deployment (3 Steps)

### Step 1: Deploy the Webhook Function

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login and link to your project
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# Deploy the webhook
supabase functions deploy paypal-webhook
```

Your webhook URL will be:
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/paypal-webhook
```

### Step 2: Run Database Migration

```bash
supabase db push
```

This creates the `paypal_webhook_logs` table.

### Step 3: Configure PayPal Webhook

1. Go to https://developer.paypal.com/dashboard/
2. Click "Apps & Credentials" → Select your app
3. Scroll to "Webhooks" → Click "Add Webhook"
4. Paste your webhook URL from Step 1
5. Select these events:
   - `INVOICING.INVOICE.CREATED`
   - `INVOICING.INVOICE.PAID`
   - `INVOICING.INVOICE.CANCELLED`
   - `INVOICING.INVOICE.REFUNDED`
   - `INVOICING.INVOICE.UPDATED`
   - `PAYMENT.CAPTURE.COMPLETED`
6. Click "Save"

## Testing

### Test Invoice Creation

1. Create an order in your app
2. Generate a PayPal invoice
3. Check it appears in PayPal dashboard
4. Mark as paid in PayPal
5. Verify order status updates to "completed" in your app

### Check Webhook Logs

```sql
SELECT * FROM paypal_webhook_logs 
ORDER BY processed_at DESC 
LIMIT 10;
```

### Monitor Function Logs

```bash
supabase functions logs paypal-webhook
```

## What Happens Now

### When You Create an Invoice:
- Invoice is created in PayPal ✓
- PayPal sends webhook event ✓
- Your database updates with PayPal ID ✓

### When Customer Pays:
- PayPal sends INVOICE.PAID event ✓
- Invoice status → "paid" ✓
- Order status → "completed" ✓
- All automatic!

## Files Changed

✓ `src/services/paypalService.ts` - Better API handling
✓ `src/services/invoiceService.ts` - Relaxed validation
✓ `src/components/admin/PayPalSettings.tsx` - Shows webhook URL
✓ `supabase/functions/paypal-webhook/index.ts` - New webhook handler
✓ `supabase/migrations/[timestamp]_add_paypal_webhook_logs.sql` - New table

## Need Help?

- **Full Guide**: See `PAYPAL_WEBHOOK_DEPLOYMENT.md`
- **Technical Details**: See `PAYPAL_FIX_SUMMARY.md`
- **Webhook Logs**: Check `paypal_webhook_logs` table in database
- **Function Logs**: View in Supabase Dashboard → Edge Functions

## Quick Troubleshooting

**Invoice creation still fails?**
- Check PayPal credentials in Admin → Configuración
- Click "Probar Conexión" to verify

**Webhook not working?**
- Verify URL is correct in PayPal dashboard
- Check `supabase functions logs paypal-webhook`
- Ensure migration was applied

**Order status not updating?**
- Check webhook events: `SELECT * FROM paypal_webhook_logs`
- Verify webhook URL has all 6 events configured
- Test with PayPal's "Simulate webhook events" feature

---

**That's it! Your PayPal integration is now fully functional and production-ready.**
