# Shipday Debugging - Enhanced Logging & Fixes Applied

## What Was Fixed

### 1. **Database Migration Applied**
Fixed existing `shipday_config` records that had NULL time fields:
```sql
UPDATE shipday_config
SET
  default_pickup_time = '19:00:00',
  default_delivery_time = '20:30:00'
WHERE
  default_pickup_time IS NULL
  OR default_delivery_time IS NULL;
```

**Why this was needed:**
- When columns were added with DEFAULT values, existing records didn't get updated
- NULL time values caused Shipday to use current time instead of configured times

### 2. **Enhanced Logging Added**
Added comprehensive logging at three critical points:

#### A. Order Transformation (`transformOrderToShipday`)
Logs what data is being sent:
```
=== TRANSFORM ORDER TO SHIPDAY ===
Order ID: [order_id]
Delivery Date Parameter: [date from function call]
Order delivery_date field: [from database]
Order week_delivery_dates: [array from database]
Loaded Config:
- default_pickup_time: [from config]
- default_delivery_time: [from config]
Built DateTime Fields:
- deliveryTime: [final datetime sent to Shipday]
- pickupTime: [final datetime sent to Shipday]
=================================
```

#### B. Delivery Date Selection (`getActualDeliveryDate`)
Logs how the delivery date is determined:
```
=== GET ACTUAL DELIVERY DATE ===
Order ID: [order_id]
Selected Date (UI filter): [date from filter]
Order week_delivery_dates: [array]
Order delivery_date: [single date]
Order order_date: [order creation date]
✓ Using [source]: [final date]
================================
```

#### C. API Response (`submitOrder`)
Already had this, but worth noting:
```
=== SHIPDAY RESPONSE ANALYSIS ===
Response keys: [all fields in response]
orderId: [Shipday's order ID]
orderNumber: [Shipday's order number]
Full response: [complete JSON]
================================
```

## Testing Instructions

### Step 1: Open Browser Console
Before submitting any orders, open the browser console (F12 → Console tab).

### Step 2: Clear Console and Submit Test Order
1. Clear the console (trash icon or Ctrl+L)
2. Go to **Envíos → Lista de Entregas**
3. Select a **specific delivery date** (not a range)
4. Click **"Gestión Shipday"**
5. Select an order and click **"Enviar a Shipday"**

### Step 3: Analyze Console Logs

Look for these log sections in order:

#### Expected Log Flow:
```
1. === GET ACTUAL DELIVERY DATE ===
   → Check: Does "Selected Date" match your UI filter date?
   → Check: Are week_delivery_dates populated?
   → Check: Which date is being used (✓ line)?

2. === TRANSFORM ORDER TO SHIPDAY ===
   → Check: Does "Delivery Date Parameter" match the date from step 1?
   → Check: Are default_pickup_time and default_delivery_time showing values?
   → Check: Do deliveryTime and pickupTime have correct format?
     Example: "2026-02-02T20:30:00"

3. === SHIPDAY API REQUEST ===
   → Check: Request body includes "deliveryTime" and "pickupTime"
   → Verify format is "YYYY-MM-DDTHH:MM:SS"

4. === SHIPDAY RESPONSE ANALYSIS ===
   → Check: Is orderId present?
   → Check: Is orderNumber present?
   → Check: success is not false
```

### Step 4: Identify Issues

#### Issue A: Wrong Delivery Date
**Symptoms:**
- Date in Shipday shows "today" instead of actual delivery date
- Console shows: `⚠ Falling back to order.order_date`

**Causes:**
- `week_delivery_dates` is empty or NULL
- UI filter date doesn't match any delivery date in the array

**Solutions:**
1. Check database: `SELECT order_id, delivery_date, weeks_count FROM orders WHERE order_id = '[order_id]'`
2. Check order_weeks: `SELECT * FROM order_weeks WHERE order_id = '[order_id]'`
3. Verify delivery service query includes `week_delivery_dates`

#### Issue B: Wrong Delivery Time
**Symptoms:**
- Time in Shipday shows current time or 12:00 AM instead of 8:30 PM
- Console shows NULL for `default_pickup_time` or `default_delivery_time`

**Causes:**
- Config table has NULL values (should be fixed by migration)
- Config wasn't loaded properly

**Solutions:**
1. Check config: `SELECT * FROM shipday_config WHERE is_active = true`
2. Verify both time fields have values (should be '19:00:00' and '20:30:00')
3. If NULL, the migration didn't run - run it manually

#### Issue C: Order Not Found in Shipday
**Symptoms:**
- Database shows "enviado" (success)
- Shipday management modal shows "No encontrado"

**Causes:**
- Order was deleted from Shipday manually
- Order number mismatch
- Date filtering issue

**Solutions:**
1. Check Shipday API response logs for orderId and orderNumber
2. Use "Eliminar Registros" to clear local records
3. Resubmit the order

## Verify Database Config

Run this query to check your Shipday configuration:

```sql
SELECT
  id,
  restaurant_name,
  default_pickup_time,
  default_delivery_time,
  is_active,
  created_at
FROM shipday_config
WHERE is_active = true;
```

**Expected Result:**
- `default_pickup_time`: `19:00:00` (or your custom time)
- `default_delivery_time`: `20:30:00` (or your custom time)
- Both should NOT be NULL

**If NULL:**
Run the fix migration manually:
```sql
UPDATE shipday_config
SET
  default_pickup_time = '19:00:00',
  default_delivery_time = '20:30:00'
WHERE
  default_pickup_time IS NULL
  OR default_delivery_time IS NULL;
```

## Verify Order Data Structure

Check how orders are being fetched:

```sql
-- Check a specific order's delivery dates
SELECT
  o.order_id,
  o.order_date,
  o.delivery_date,
  ow.week_number,
  ow.delivery_date as week_delivery_date
FROM orders o
LEFT JOIN order_weeks ow ON o.order_id = ow.order_id
WHERE o.order_id = '[your_order_id]'
ORDER BY ow.week_number;
```

**Expected Result:**
- If multi-week order: Multiple rows with different `week_delivery_date` values
- If single week order: One row with `week_delivery_date`

## Common Scenarios & Solutions

### Scenario 1: "Date is correct but time is wrong"
**Solution:**
- Config times are NULL → Run fix migration
- Times in console show as undefined → Check config is active and loaded

### Scenario 2: "Date shows as today instead of delivery date"
**Solution:**
- `week_delivery_dates` is empty → Check delivery service query
- Selected date doesn't match → Verify order belongs to selected date
- Using wrong date source → Check console for "GET ACTUAL DELIVERY DATE" logs

### Scenario 3: "Order marked as success but not in Shipday"
**Solution:**
- Check if response had `success: false` but still saved (bug)
- Verify Shipday API didn't return an error
- Check if order was deleted manually in Shipday
- Use "Eliminar Registros" and resubmit

## Quick Checklist

Before reporting a new issue, verify:

- [ ] Browser console is open and logging is visible
- [ ] Config has time values (not NULL)
- [ ] Order has `week_delivery_dates` populated
- [ ] Selected date in UI matches order's delivery dates
- [ ] Console shows correct format: "YYYY-MM-DDTHH:MM:SS"
- [ ] Shipday API response includes orderId
- [ ] Database record was created in shipday_submissions

## Files Modified

1. **src/services/shipdayService.ts**
   - Added logging in `transformOrderToShipday()`
   - Added logging in `getActualDeliveryDate()`
   - Enhanced order number extraction
   - Enhanced API response logging

2. **supabase/migrations/[timestamp]_fix_shipday_config_time_defaults.sql**
   - Updates NULL time fields in existing records

## Next Steps

1. **Test with the enhanced logging** - Submit one order and review console logs
2. **Share console output** - If issues persist, share the console logs
3. **Verify database state** - Check config and order data with provided queries
4. **Iterate** - Use the logging to identify exactly where the issue occurs

The logging will show us:
- What date is being used ✅
- What time is being sent ✅
- What Shipday returns ✅
- Where data is coming from ✅

This makes debugging much easier than guessing!
