# PayPal Integration - Deployment Checklist

Use this checklist to ensure successful deployment of the PayPal integration fixes.

## Pre-Deployment

- [ ] Review changes in `PAYPAL_FIX_SUMMARY.md`
- [ ] Read `QUICK_START.md` for deployment overview
- [ ] Backup current database: `supabase db dump -f backup.sql`
- [ ] Backup current PayPal config from database
- [ ] Have PayPal Developer Dashboard credentials ready
- [ ] Verify Supabase CLI is installed: `supabase --version`

## Deployment Steps

### 1. Deploy Webhook Function

- [ ] Login to Supabase CLI: `supabase login`
- [ ] Link to your project: `supabase link --project-ref YOUR_PROJECT_REF`
- [ ] Deploy webhook: `supabase functions deploy paypal-webhook`
- [ ] Verify deployment: `supabase functions list` (should show paypal-webhook)
- [ ] Note your webhook URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/paypal-webhook`

### 2. Apply Database Migration

- [ ] Run migration: `supabase db push`
- [ ] Verify table created: Check for `paypal_webhook_logs` in Supabase dashboard
- [ ] Check table has correct columns: `id`, `event_id`, `event_type`, `event_data`, etc.
- [ ] Verify indexes are created (3 indexes on the table)
- [ ] Confirm RLS is enabled on the table

### 3. Configure PayPal Webhook

- [ ] Go to https://developer.paypal.com/dashboard/
- [ ] Navigate to "Apps & Credentials"
- [ ] Select your application (or create one if needed)
- [ ] Scroll to "Webhooks" section
- [ ] Click "Add Webhook"
- [ ] Enter webhook URL from Step 1
- [ ] Select event: `INVOICING.INVOICE.CREATED`
- [ ] Select event: `INVOICING.INVOICE.PAID`
- [ ] Select event: `INVOICING.INVOICE.CANCELLED`
- [ ] Select event: `INVOICING.INVOICE.REFUNDED`
- [ ] Select event: `INVOICING.INVOICE.UPDATED`
- [ ] Select event: `PAYMENT.CAPTURE.COMPLETED`
- [ ] Click "Save"
- [ ] Note your Webhook ID from PayPal

## Post-Deployment Testing

### 4. Test Invoice Creation

- [ ] Open your application
- [ ] Navigate to Orders
- [ ] Select an order to create invoice
- [ ] Click "Crear Factura de PayPal"
- [ ] Verify no error message appears
- [ ] Check invoice created successfully
- [ ] Verify `paypal_invoice_id` is populated in database
- [ ] Open PayPal dashboard and confirm invoice appears there
- [ ] Check invoice details match (amount, items, customer)

### 5. Test Webhook Events

- [ ] In PayPal dashboard, find your webhook
- [ ] Click "Simulate webhook events"
- [ ] Select "INVOICING.INVOICE.CREATED"
- [ ] Click "Send test"
- [ ] Check webhook logs: `SELECT * FROM paypal_webhook_logs ORDER BY processed_at DESC LIMIT 1;`
- [ ] Verify event was logged with status "success"
- [ ] Check Supabase function logs: `supabase functions logs paypal-webhook`
- [ ] Verify no errors in function logs

### 6. Test Payment Flow

- [ ] In PayPal dashboard, mark a test invoice as "Paid"
- [ ] Wait 10-30 seconds for webhook to process
- [ ] Check webhook logs for INVOICE.PAID event
- [ ] Verify invoice status updated to "paid" in your database
- [ ] Verify order status updated to "completed" in your database
- [ ] Check the update timestamps are recent

### 7. Test Webhook UI

- [ ] Open your app's admin panel
- [ ] Navigate to PayPal Settings (Configuración > PayPal)
- [ ] Verify webhook URL is displayed correctly
- [ ] Verify webhook events list is shown
- [ ] Verify setup instructions are visible
- [ ] Test "Copy" button for webhook URL

## Monitoring Setup

### 8. Set Up Monitoring

- [ ] Bookmark Supabase Edge Functions page for webhook logs
- [ ] Create saved query for webhook logs:
  ```sql
  SELECT event_type, status, processed_at, error_message
  FROM paypal_webhook_logs
  ORDER BY processed_at DESC
  LIMIT 50;
  ```
- [ ] Set up alert for failed webhooks (optional):
  ```sql
  SELECT COUNT(*) FROM paypal_webhook_logs
  WHERE status = 'error' AND processed_at > NOW() - INTERVAL '1 hour';
  ```
- [ ] Add webhook monitoring to your dashboard (optional)

## Verification

### 9. Final Verification

- [ ] Run verification script: `./verify-paypal-fix.sh`
- [ ] All checks pass (green checkmarks)
- [ ] Invoice creation works without errors
- [ ] Webhook receives and processes events
- [ ] Order statuses update automatically
- [ ] No errors in function logs
- [ ] No 400 errors in PayPal webhook dashboard

### 10. Documentation

- [ ] Update team documentation with webhook URL
- [ ] Share deployment notes with team
- [ ] Document any environment-specific configurations
- [ ] Note Webhook ID for future reference
- [ ] Save backup location for rollback if needed

## Rollback Plan (If Needed)

If something goes wrong:

- [ ] Delete webhook function: `supabase functions delete paypal-webhook`
- [ ] Remove webhook from PayPal dashboard
- [ ] Drop table: `DROP TABLE paypal_webhook_logs;`
- [ ] Restore code files from git/backup
- [ ] Restore database from backup if needed

## Success Criteria

You're successful when:

- ✓ Invoice creation completes without errors
- ✓ Invoice appears in PayPal dashboard
- ✓ Webhook events logged in `paypal_webhook_logs` table
- ✓ Orders auto-complete when invoices are paid
- ✓ No 400 errors in PayPal webhook delivery history
- ✓ Function logs show successful processing
- ✓ Admin UI displays webhook configuration

## Post-Deployment

### Next Steps

- [ ] Monitor webhook logs for first 24 hours
- [ ] Process a few real orders through the system
- [ ] Verify automatic order completion works
- [ ] Update to production PayPal credentials (when ready)
- [ ] Configure production webhook in PayPal
- [ ] Remove sandbox testing data (optional)

### Production Considerations

- [ ] Review webhook signature verification (currently basic)
- [ ] Consider rate limiting for webhook endpoint
- [ ] Set up error alerting for failed webhooks
- [ ] Document escalation process for webhook failures
- [ ] Plan for webhook retry mechanism if needed

## Support

If you encounter issues:

1. Check `paypal_webhook_logs` table for errors
2. Review function logs: `supabase functions logs paypal-webhook`
3. Check PayPal webhook delivery history
4. Review documentation: `PAYPAL_WEBHOOK_DEPLOYMENT.md`
5. Check troubleshooting section in `QUICK_START.md`

## Completion

- [ ] All checklist items completed
- [ ] System tested and working
- [ ] Team notified of changes
- [ ] Documentation updated
- [ ] Monitoring in place

**Deployment completed on:** ________________

**Deployed by:** ________________

**Notes:** 
_____________________________________________________________________________
_____________________________________________________________________________
_____________________________________________________________________________

---

**Status**: □ Not Started  □ In Progress  ☑ Complete

**Rollback Required**: □ Yes  □ No

**Issues Encountered**: □ Yes  □ No

If issues, describe: ___________________________________________________________
