# Shipday Debugging Enhancement

## Summary
Enhanced the Shipday integration with comprehensive debugging and a connection test feature to diagnose authorization and API response issues.

## Changes Made

### 1. Enhanced API Request Debugging (`shipdayService.ts`)

**Before:**
- Basic logging of request and response
- No visibility into authorization header format
- No detailed response inspection

**After:**
- **Comprehensive request logging:**
  - URL and HTTP method
  - Masked API key (shows first 6 and last 4 characters)
  - API key length and space detection
  - Full request body (formatted JSON)

- **Detailed response logging:**
  - HTTP status code and status text
  - Content-Type header
  - All response headers
  - Raw response text (before parsing)
  - Parsed JSON response (if valid)
  - Parse error details (if JSON parsing fails)

- **API Key Cleaning:**
  - Automatically trims whitespace from API key
  - Prevents issues with accidentally copied spaces

### 2. Added Connection Test Feature

**New `testConnection()` method:**
- Tests the API key by fetching orders from Shipday
- Returns success/failure status with detailed error messages
- Helps verify authorization before submitting actual orders

**UI Integration:**
- Added "Test Connection" button in Shipday Settings
- Shows clear success/failure messages
- Provides troubleshooting tips for common issues
- Only visible when API key is configured

### 3. Enhanced Submission Logging

**Improved logging throughout the order submission process:**
- When recording submissions to database
- Success/failure confirmation messages
- Full API response capture for debugging

## How to Use

### Testing Your API Key

1. Go to **Admin → System Settings → Shipday Configuration**
2. Configure your API key and restaurant details
3. Save the configuration
4. Click **"Probar Conexión a Shipday"** (Test Connection to Shipday)
5. Check the result:
   - ✓ Green = API key is valid
   - ✗ Red = API key issue or connection problem

### Debugging Order Submissions

When submitting orders to Shipday:

1. Open browser console (F12)
2. Navigate to **Envíos → Lista de Entregas**
3. Select a delivery date
4. Click **"Enviar a Shipday"**
5. Review console logs:

```
=== SHIPDAY API REQUEST ===
URL: https://api.shipday.com/orders
Method: POST
Authorization Header: Basic BgxsDw...dS13
API Key Length: 28
API Key has spaces: false
Request Body: {...}
==========================

=== SHIPDAY API RESPONSE ===
Status: 201
Status Text: Created
Content-Type: application/json
Response Headers: {...}
Raw Response: {...}
Parsed Response: {...}
============================
```

## Common Issues and Solutions

### Issue 1: Orders Report Success But Don't Appear in Shipday

**Debugging Steps:**
1. Check console for "SHIPDAY API RESPONSE" section
2. Verify Status is 201 or 200
3. Check if `orderId` is present in parsed response
4. Verify the API key doesn't contain spaces: `API Key has spaces: false`

**Possible Causes:**
- API key format incorrect (spaces, special characters)
- Wrong authorization header format
- Shipday API returning success but not creating order
- Database recording issue vs actual API issue

### Issue 2: Authorization Failed

**Console will show:**
```
Status: 401
Status Text: Unauthorized
```

**Solutions:**
1. Verify API key is correct (copy from Shipday dashboard)
2. Check for extra spaces in API key
3. Ensure using correct Shipday account
4. Test with the "Test Connection" button first

### Issue 3: API Key Contains Spaces

If you see: `API Key has spaces: true`

**Solution:**
1. Go to Shipday Settings
2. Click "Edit"
3. Click the eye icon to show the API key
4. Remove any extra spaces
5. Save the configuration

## API Key Format

**Correct Format:**
```
Authorization: Basic YOUR_API_KEY_HERE
```

The API key should be:
- A single continuous string
- No spaces in the middle
- Usually contains letters, numbers, and dots
- Example format: `BgxsDwd00n.LNNn90QydrjgZ1K9dS13`

**Note:** The curl example you provided showed a space in the API key:
```bash
Authorization: Basic BgxsDwd00n.LNNn9 0QydrjgZ1K9dS13
                                       ^ space here
```

This space should NOT be there. The correct key should be:
```bash
Authorization: Basic BgxsDwd00n.LNNn90QydrjgZ1K9dS13
```

## Next Steps

1. **Test the Connection**
   - Use the "Test Connection" button to verify your API key works

2. **Check Console Logs**
   - Open browser console (F12)
   - Submit a test order
   - Review all the detailed logs

3. **Verify API Response**
   - Check if Shipday returns `orderId` in response
   - Verify status is 200 or 201
   - Look for any error messages in the raw response

4. **Check Shipday Dashboard**
   - Log into Shipday
   - Verify orders appear in their dashboard
   - Check if there are any webhook or API limitations

## Files Modified

- `/src/services/shipdayService.ts` - Enhanced debugging and test connection
- `/src/components/admin/ShipdaySettings.tsx` - Added test connection UI

## Technical Details

### Authorization Header Format

The code uses:
```typescript
Authorization: Basic ${api_key}
```

Where `api_key` is the raw API key from your Shipday dashboard. According to Shipday's API documentation, this is the correct format (not Base64 encoded).

### Response Inspection

The enhanced logging captures:
- Raw response text (before JSON parsing)
- All HTTP headers
- Detailed error information
- Success confirmation with order IDs

This allows you to see exactly what Shipday is returning, even if the response isn't in the expected format.
