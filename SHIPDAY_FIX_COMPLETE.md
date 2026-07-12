# Shipday Integration Fix

## Problem
Orders were not appearing in Shipday because the API request format was incorrect. The implementation was using a nested object structure that doesn't match Shipday's actual API specification.

## Root Cause
The previous implementation sent data in this format:
```json
{
  "customer": { "name": "...", "address": "..." },
  "restaurant": { "name": "...", "address": "..." },
  "orderItems": [...],
  "activityLog": { ... },
  "costing": { ... }
}
```

But Shipday's API expects a flat structure:
```json
{
  "customerName": "...",
  "customerAddress": "...",
  "restaurantName": "...",
  "orderItem": [...],
  "expectedDeliveryDate": "...",
  "totalOrderCost": ...
}
```

## Changes Made

### 1. Updated Type Definitions (`src/types/shipday.ts`)
- Removed nested interfaces (ShipdayCustomer, ShipdayRestaurant, ShipdayCosting, ShipdayActivityLog)
- Restructured `ShipdayOrderRequest` to use flat fields matching the API documentation:
  - `customerName`, `customerAddress`, `customerPhoneNumber`, `customerEmail`
  - `restaurantName`, `restaurantAddress`, `restaurantPhoneNumber`
  - `orderItem` (array, singular name)
  - `expectedDeliveryDate`, `expectedPickupTime`, `expectedDeliveryTime`
  - `totalOrderCost`, `deliveryFee`, `tips`, `tax`, `discountAmount`
  - `deliveryInstruction`, `pickupInstruction`, `orderSource`

### 2. Updated Service Layer (`src/services/shipdayService.ts`)
- Modified `transformOrderToShipday()` to create flat request structure
- Removed unsupported fields: `orderId`, `orderState`, `schedule`, `paymentMethod`
- Added `orderSource` field with value "Web Application"
- Enhanced error logging to show full request and response details
- Added console logging for debugging API calls

### 3. Key Implementation Details
- No GPS coordinates (latitude/longitude) included
- No payment method field included
- Hardcoded pickup time: 7:00 PM (12-hour format with AM/PM)
- Hardcoded delivery time: 8:30 PM (12-hour format with AM/PM)
- Interior number included in `deliveryInstruction` field
- Order items simplified to single item with order total
- Time format uses 12-hour notation (e.g., "8:30 PM") instead of 24-hour format to ensure correct interpretation by Shipday API

## Testing
When you submit orders to Shipday now, check the browser console for detailed logs:
- Request payload being sent to Shipday
- Response from Shipday API
- Success/error messages with order IDs

## API Compliance
The implementation now matches Shipday's official API documentation at https://api-docs.shipday.com for the POST /orders endpoint.

## Database Tracking
All submissions (successful and failed) are logged in the `shipday_submissions` table with:
- Order ID
- Delivery date
- Shipday order ID (on success)
- Error messages (on failure)
- Full API response
- Timestamp
