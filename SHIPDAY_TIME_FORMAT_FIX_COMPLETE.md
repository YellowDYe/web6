# Shipday Delivery Time and Order Number Fix - Complete

## Summary

Fixed critical issues with Shipday integration where delivery times were not being sent correctly and order numbers were not being saved to the database.

## Root Causes

1. **Wrong API Field Format**: The code was sending separate `expectedDeliveryDate`, `expectedPickupTime`, and `expectedDeliveryTime` fields, but Shipday's API expects combined datetime fields: `deliveryTime` and `pickupTime` in ISO format ("YYYY-MM-DDTHH:MM:SS").

2. **Missing Time Fields in Config Form**: The `getConfigForm()` method wasn't returning `default_pickup_time` and `default_delivery_time` fields, making them invisible in the admin UI.

3. **Inadequate Order Number Logging**: Limited visibility into what Shipday API was returning, making debugging difficult.

4. **Basic Order Matching Logic**: The management modal used simple string comparison which could fail with different number formats.

## Changes Made

### 1. Updated Shipday API Types (`src/types/shipday.ts`)

**Before:**
```typescript
export interface ShipdayOrderRequest {
  expectedDeliveryDate: string;
  expectedPickupTime?: string;
  expectedDeliveryTime?: string;
  // ... other fields
}
```

**After:**
```typescript
export interface ShipdayOrderRequest {
  deliveryTime: string;  // Combined datetime: "YYYY-MM-DDTHH:MM:SS"
  pickupTime?: string;   // Combined datetime: "YYYY-MM-DDTHH:MM:SS"
  // ... other fields
}
```

### 2. Fixed Order Transformation (`src/services/shipdayService.ts`)

**Before:**
```typescript
expectedDeliveryDate: expectedDeliveryDate,
expectedPickupTime: config.default_pickup_time || '19:00:00',
expectedDeliveryTime: config.default_delivery_time || '20:30:00',
```

**After:**
```typescript
// Combine date and time into ISO datetime format
const deliveryTimeString = config.default_delivery_time || '20:30:00';
const pickupTimeString = config.default_pickup_time || '19:00:00';

const deliveryTime = `${deliveryDate}T${deliveryTimeString}`;  // "2026-02-02T20:30:00"
const pickupTime = `${deliveryDate}T${pickupTimeString}`;      // "2026-02-02T19:00:00"

// In request
deliveryTime: deliveryTime,
pickupTime: pickupTime,
```

### 3. Enhanced Time Configuration (`src/services/shipdayService.ts`)

**Before:**
```typescript
async getConfigForm(): Promise<ShipdayConfigForm> {
  return {
    api_key: dbConfig.api_key,
    restaurant_name: dbConfig.restaurant_name,
    restaurant_address: dbConfig.restaurant_address,
    restaurant_phone: dbConfig.restaurant_phone
  };
}
```

**After:**
```typescript
async getConfigForm(): Promise<ShipdayConfigForm> {
  return {
    api_key: dbConfig.api_key,
    restaurant_name: dbConfig.restaurant_name,
    restaurant_address: dbConfig.restaurant_address,
    restaurant_phone: dbConfig.restaurant_phone,
    default_pickup_time: dbConfig.default_pickup_time,    // Now included
    default_delivery_time: dbConfig.default_delivery_time  // Now included
  };
}
```

### 4. Enhanced Order Number Logging (`src/services/shipdayService.ts`)

Added comprehensive logging after API response:

```typescript
console.log('=== SHIPDAY RESPONSE ANALYSIS ===');
console.log('Response keys:', Object.keys(response));
console.log('orderId:', response.orderId);
console.log('orderNumber:', response.orderNumber);
console.log('success:', response.success);
console.log('Full response:', JSON.stringify(response, null, 2));
console.log('================================');
```

Enhanced order number extraction with fallback:

```typescript
// Extract order number - try multiple possible field names
const shipdayOrderNumber = response.orderNumber || response.orderId?.toString() || orderNumber;
console.log(`Shipday order number to save: ${shipdayOrderNumber} (from field: ${response.orderNumber ? 'orderNumber' : 'orderId/fallback'})`);
```

### 5. Improved Order Matching Logic (`src/components/deliveries/ShipdayManagementModal.tsx`)

**Before:**
```typescript
const shipdayOrder = shipdayOrdersData.find((so: any) =>
  so.orderNumber === orderNumber ||
  (submission && so.orderId === submission.shipday_order_id)
);
```

**After:**
```typescript
const shipdayOrder = shipdayOrdersData.find((so: any) => {
  // Strategy 1: Direct order number match
  if (so.orderNumber === orderNumber) return true;

  // Strategy 2: Numeric comparison (extract numbers from both sides)
  const shipdayNumeric = String(so.orderNumber || '').replace(/\D/g, '');
  if (shipdayNumeric && shipdayNumeric === orderNumber) return true;

  // Strategy 3: Match by saved submission order ID
  if (submission && so.orderId === submission.shipday_order_id) return true;

  // Strategy 4: Match by saved submission order number
  if (submission?.shipday_order_number) {
    const savedNumeric = String(submission.shipday_order_number).replace(/\D/g, '');
    const shipdayOrderNumeric = String(so.orderNumber || '').replace(/\D/g, '');
    if (savedNumeric && savedNumeric === shipdayOrderNumeric) return true;
  }

  return false;
});
```

### 6. Enhanced Order Filtering (`src/services/shipdayService.ts`)

Updated `getOrdersFromShipday()` to handle both new and old field names:

```typescript
const ordersForDate = response.filter((order: any) => {
  // Try deliveryTime field first (new format)
  if (order.deliveryTime) {
    const orderDate = order.deliveryTime.split('T')[0];
    if (orderDate === normalizedDate) return true;
  }

  // Fallback to expectedDeliveryDate field (old format)
  if (order.expectedDeliveryDate) {
    const orderDate = order.expectedDeliveryDate.split('T')[0];
    if (orderDate === normalizedDate) return true;
  }

  return false;
});
```

## Expected Behavior After Fix

### Delivery Times
- Shipday will now receive delivery times in the correct format: `"2026-02-02T20:30:00"`
- Pickup times will also be sent correctly: `"2026-02-02T19:00:00"`
- Shipday dashboard should display the correct delivery times instead of showing 12:00 AM

### Order Numbers
- Order numbers will be properly extracted from API responses
- Enhanced logging will show exactly what Shipday returns
- Fallback logic ensures numbers are saved even if field names change
- Database will track order numbers for better order matching

### Order Matching
- More robust matching with 4 different strategies
- Handles numeric-only comparisons
- Works with both orderId and orderNumber fields
- Provides detailed console logging for debugging

## Testing Checklist

1. **Submit a new order to Shipday:**
   - Check console logs for "SHIPDAY RESPONSE ANALYSIS"
   - Verify deliveryTime and pickupTime in request body
   - Confirm times appear correctly in Shipday dashboard

2. **Verify order number saving:**
   - Check console logs for "Shipday order number to save"
   - Query database: `SELECT * FROM shipday_submissions ORDER BY submitted_at DESC LIMIT 5`
   - Verify shipday_order_number is populated

3. **Test order matching:**
   - Open Shipday Management Modal
   - Check console logs for "Match found for..." messages
   - Verify orders show correct status in both DB and Shipday columns

4. **Check time configuration:**
   - Open Admin > Shipday Settings
   - Verify pickup and delivery time fields are visible
   - Update times and test submission

## Rollback Instructions

If issues occur, the changes can be reverted by:

1. Revert `src/types/shipday.ts` to use old field names
2. Revert `src/services/shipdayService.ts` transformation logic
3. Clear any failed submissions from database

## Related Files Modified

- `src/types/shipday.ts` - Updated API request interface
- `src/services/shipdayService.ts` - Fixed transformation, config, logging, and filtering
- `src/components/deliveries/ShipdayManagementModal.tsx` - Enhanced order matching

## Additional Notes

- The fix maintains backward compatibility by checking both old and new field names when reading from Shipday
- All changes are non-breaking for existing data
- Enhanced logging helps identify future API changes
- Time format follows ISO 8601 standard: "YYYY-MM-DDTHH:MM:SS"

## Next Steps

1. Monitor console logs during next batch submission
2. Verify delivery times in Shipday dashboard
3. Check database for proper order number storage
4. Consider adding timezone suffix if needed (e.g., "T20:30:00-06:00")
