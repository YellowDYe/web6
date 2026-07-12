# Shipday Integration - Quick Start Guide

## Setup (5 minutes)

### Step 1: Get Your Shipday API Key
1. Go to https://app.shipday.com/
2. Log in to your account
3. Click **Settings** → **API**
4. Copy your API Key

### Step 2: Configure in System
1. In your application, go to **Admin** → **Configuración del Sistema**
2. Scroll down to **Configuración de Shipday**
3. Click **Editar**
4. Fill in the form:
   - **API Key:** Paste your Shipday API key
   - **Nombre del Restaurante:** Your business name (e.g., "Hola Dieta")
   - **Dirección:** Your complete business address (this will be the pickup location)
   - **Teléfono:** Your business phone number
5. Click **Guardar**

## Usage

### To Send Orders to Shipday:
1. Go to **Envíos** → **Lista de Entregas**
2. Select a **single date** (not a date range) from the date picker
3. Review the orders displayed
4. Click the **"Enviar a Shipday"** button (blue button with paper plane icon)
5. Confirm when prompted
6. Wait for the submission to complete
7. Review the results summary

### Important Notes:
- ✅ Button only appears when Shipday is configured
- ✅ Only works with single-date selection (not date ranges)
- ✅ All orders for that date will be sent
- ✅ Orders already sent won't be duplicated
- ✅ Each submission is tracked in the database

## What Happens

When you click "Enviar a Shipday":
1. System validates all orders have complete information
2. Orders are sent to Shipday one by one (with small delays)
3. Each order is created in Shipday with:
   - Customer name and contact info
   - Complete delivery address
   - Expected delivery date
   - Any special delivery instructions
4. Results are shown (success/failure count)
5. All submissions are logged for reference

## Troubleshooting

### Button doesn't appear
- Check that Shipday is configured in Admin settings
- Verify API key is entered correctly

### Button is disabled
- Make sure you selected a single date (not a range)
- Check that there are orders for that date

### Some orders fail
- Common reasons:
  - Missing customer phone number
  - Incomplete customer address
  - Invalid API key
- Failed orders will show error message
- Successfully sent orders are not affected

### All orders fail
- Check your Shipday API key is correct
- Verify your Shipday account is active
- Check internet connection

## Best Practices

1. **Test First:** Try with 1-2 orders before sending large batches
2. **Single Dates:** Always use single-date selection for Shipday
3. **Complete Data:** Ensure customers have phone numbers and addresses
4. **Review Results:** Always check the submission summary
5. **Check Shipday:** Verify orders appear correctly in Shipday dashboard

## Example Workflow

```
1. Select date: January 25, 2026
2. System shows: 15 orders for that date
3. Click "Enviar a Shipday"
4. Confirm: "Send 15 orders to Shipday?"
5. Wait: Orders are being sent... (30 seconds)
6. Results:
   - Total: 15
   - Success: 14
   - Failed: 1 (Order #123: Missing phone number)
7. Fix: Update customer #123 phone number
8. Retry: Can send that specific order again
```

## Getting Help

- **Shipday Support:** https://shipday.com/support
- **API Documentation:** https://api.shipday.com/docs
- **Check Logs:** View `shipday_submissions` table in database for detailed logs

## Quick Reference

| Action | Location |
|--------|----------|
| Configure Shipday | Admin → Configuración del Sistema |
| Send Orders | Envíos → Lista de Entregas |
| View Shipday Orders | https://app.shipday.com/ |
| Get API Key | Shipday Dashboard → Settings → API |

That's it! You're ready to use Shipday integration. 🚀
