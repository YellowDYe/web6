# Shipday Integration Summary

## Overview
This document describes the complete Shipday API integration implemented in the system. The integration allows automatic creation of delivery orders in Shipday directly from the Lista de Entregas page.

## What Was Implemented

### 1. Database Schema
Created a new table `shipday_submissions` to track all order submissions to Shipday:
- Stores order ID, delivery date, and submission status
- Keeps Shipday order ID and order number for reference
- Logs API responses and error messages
- Enables audit trail of all Shipday interactions

**Migration file:** `supabase/migrations/[timestamp]_create_shipday_submissions_table.sql`

### 2. Type Definitions
Created comprehensive TypeScript types for Shipday API integration:
- `ShipdayCustomer` - Customer information format
- `ShipdayRestaurant` - Restaurant/pickup location format
- `ShipdayOrderRequest` - Complete order submission format
- `ShipdayOrderResponse` - API response format
- `ShipdaySubmission` - Database record format
- `ShipdayConfig` - Configuration settings format

**File:** `src/types/shipday.ts`

### 3. Shipday Service
Created a complete service layer for Shipday API communication:
- Configuration management (API key, restaurant details)
- Order data transformation from internal format to Shipday format
- API request handling with proper authentication
- Batch order submission with rate limiting
- Error handling and retry logic
- Submission tracking in database

**File:** `src/services/shipdayService.ts`

**Key features:**
- Loads configuration from system settings
- Transforms delivery orders to Shipday format
- Validates required customer data (phone, address)
- Submits orders with 500ms delay between requests
- Records all submissions (success and failure) in database
- Prevents duplicate submissions

### 4. Admin Configuration Interface
Created a settings component for configuring Shipday:
- API Key management (secured input field)
- Restaurant/business name
- Restaurant address (used as pickup location)
- Restaurant phone number
- Edit/save functionality with validation
- Instructions for obtaining API credentials

**File:** `src/components/admin/ShipdaySettings.tsx`

The component is integrated into the Admin settings page alongside PayPal and Stripe settings.

### 5. Lista de Entregas Integration
Updated the delivery list page with Shipday submission functionality:
- Added "Enviar a Shipday" button (blue, next to Export CSV)
- Button only appears when Shipday is configured
- Button only enabled for single-date selection (not date ranges)
- Shows loading state during submission
- Displays detailed success/failure results
- Confirmation dialog before sending

**File:** `src/pages/envios/ListaEntregas.tsx`

## How It Works

### Configuration Steps
1. Go to Admin → Configuración del Sistema
2. Scroll to "Configuración de Shipday"
3. Click "Editar"
4. Enter your Shipday API Key
5. Enter your restaurant/business name
6. Enter your complete restaurant address
7. Enter your restaurant phone number
8. Click "Guardar"

### Using Shipday Integration
1. Go to Envíos → Lista de Entregas
2. Select a **specific date** (not a range) using the date picker
3. Review the orders that will be sent
4. Click the "Enviar a Shipday" button
5. Confirm the submission
6. Wait for the process to complete
7. Review the results summary

### What Gets Sent to Shipday
For each order, the following information is sent:
- **Order Number:** Internal order ID
- **Customer Name:** Order customer name
- **Customer Address:** Complete address (street, number, interior, colonia, delegacion, postal code)
- **Customer Phone:** Customer phone number
- **Customer Email:** Customer email (if available)
- **Pickup Location:** Configured restaurant name, address, and phone
- **Order Items:** Order ID with total price
- **Delivery Date:** Expected delivery date
- **Delivery Instructions:** Customer delivery instructions (if any)
- **Payment Method:** Marked as "PREPAID"

### Data Validation
Before submission, the system validates:
- Customer has a phone number
- Customer has a complete address (street and colonia minimum)
- Shipday configuration is complete
- A single date is selected (not a range)

### Error Handling
The system handles various error scenarios:
- Missing or incomplete customer data
- API authentication failures
- Network timeout issues
- API rate limiting
- Individual order failures in batch submissions

All errors are:
- Logged to the database
- Displayed to the user with details
- Do not stop processing of remaining orders

### Submission Tracking
All submissions are recorded in the `shipday_submissions` table:
- Success: Records Shipday order ID and order number
- Failure: Records error message
- Can be queried to check if an order was already sent
- Provides audit trail for troubleshooting

## Technical Details

### API Authentication
- Uses HTTP Basic Authentication
- API key is stored securely in system settings
- Header format: `Authorization: Basic {api_key}`

### Order Transformation
The system transforms internal order data to match Shipday's API format:
- Combines address fields into single string
- Formats dates in Shipday format (yyyy-mm-dd)
- Converts timestamps to ISO 8601 UTC format
- Maps order data to Shipday order items

### Rate Limiting
- Adds 500ms delay between consecutive API requests
- Prevents overwhelming Shipday API
- Processes orders sequentially to maintain order

### Batch Processing
When submitting multiple orders:
1. Orders are processed one at a time
2. Each result is tracked individually
3. Failures don't stop processing
4. Final summary shows total success/failure counts
5. Failed orders include error details

## Database Schema

### shipday_submissions Table
```sql
CREATE TABLE shipday_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL,
  delivery_date date NOT NULL,
  shipday_order_id integer,
  shipday_order_number text,
  submission_status text NOT NULL CHECK (submission_status IN ('pending', 'success', 'failed')),
  api_response jsonb,
  error_message text,
  submitted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

## Configuration Storage

Shipday configuration is stored in the `system_settings` table:
- `shipday_api_key` - API authentication key
- `shipday_restaurant_name` - Restaurant/business name
- `shipday_restaurant_address` - Pickup location address
- `shipday_restaurant_phone` - Pickup location phone

## Future Enhancements (Not Implemented)

Possible future improvements:
1. View order status in Shipday from the system
2. Update order status when driver completes delivery
3. Webhook integration for status updates from Shipday
4. Support for driver assignment through Shipday
5. Tracking link display in order details
6. Proof of delivery image retrieval
7. Route optimization integration
8. Real-time delivery tracking

## Testing Recommendations

Before using in production:
1. Configure Shipday with test API credentials
2. Test with a single order first
3. Verify order appears correctly in Shipday
4. Test with orders missing phone numbers
5. Test with orders missing addresses
6. Test batch submission with multiple orders
7. Verify error handling for failed submissions
8. Check that duplicate submissions are prevented

## Support and Documentation

### Shipday API Documentation
https://api.shipday.com/docs

### Shipday Dashboard
https://app.shipday.com/

### Getting API Key
1. Log in to Shipday Dashboard
2. Go to Settings → API
3. Copy your API Key

## Files Modified/Created

### New Files
- `src/types/shipday.ts` - Type definitions
- `src/services/shipdayService.ts` - Service layer
- `src/components/admin/ShipdaySettings.tsx` - Admin configuration UI
- `supabase/migrations/[timestamp]_create_shipday_submissions_table.sql` - Database schema

### Modified Files
- `src/pages/envios/ListaEntregas.tsx` - Added submission button and logic
- `src/components/admin/SystemSettings.tsx` - Added Shipday settings component

## Summary

The Shipday integration is now fully functional and ready to use. It provides a simple, one-click solution for creating delivery orders in Shipday directly from your delivery list. The integration includes proper error handling, submission tracking, and a user-friendly configuration interface.

To start using it:
1. Configure your Shipday credentials in Admin settings
2. Go to Lista de Entregas
3. Select a delivery date
4. Click "Enviar a Shipday"

The system will handle the rest automatically!
