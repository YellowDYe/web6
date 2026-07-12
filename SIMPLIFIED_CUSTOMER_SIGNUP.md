# Simplified Customer Signup Flow

## Overview
The customer signup flow has been simplified by removing the `pending_customers` table and intermediate storage. Customers are now created/updated directly in a single database operation.

## Previous Flow (Complex)
```
1. User fills signup form
2. Check if email exists → get existing_customer_id
3. Create auth user
4. Call store_pending_customer() → write to pending_customers table
5. Call complete_customer_registration() → read from pending_customers
   - If existing customer → update with auth_user_id
   - If new → create customer record
6. Delete from pending_customers
7. Fetch customer data
8. Done
```

**Problems:**
- Two synchronous RPC calls doing sequential work
- Temporary table used as "pass-through" storage
- Complex RLS policies for pending_customers
- Cleanup functions needed for expired records
- Email verification callback handling required

## New Flow (Simple)
```
1. User fills signup form
2. Check if email exists → get existing_customer_id
3. Create auth user
4. Call create_customer_account() → directly create/update customer
5. Fetch customer data
6. Done
```

**Benefits:**
- ✨ One function call instead of two
- 🚀 Faster (no intermediate writes/reads)
- 🔒 Simpler RLS policies
- 📦 No temporary storage
- 🧹 No cleanup needed
- 💯 No email verification callback complexity

## Technical Changes

### Database Migration
**File:** `supabase/migrations/20251212000000_simplify_customer_signup_remove_pending.sql`

**What it does:**
1. Creates `create_customer_account()` function
   - Accepts all customer data + restrictions in one call
   - If `existing_customer_id` provided → UPDATE customer
   - If no existing customer → CREATE new customer
   - Handles customer_restrictions inserts
   - Returns complete customer record with restrictions

2. Removes pending_customers infrastructure
   - Drops `pending_customers` table
   - Drops `store_pending_customer()` function
   - Drops `complete_customer_registration()` function
   - Drops `cleanup_expired_pending_customers()` function

### Frontend Changes

**File:** `src/customer/contexts/CustomerAuthContext.tsx`

**signup() function:**
- Line 174-204: Replaced two RPC calls with single `create_customer_account()`
- No more `store_pending_customer()`
- No more `complete_customer_registration()`
- Direct account creation

**File:** `src/pages/AuthCallback.tsx`

**handleAuthCallback() function:**
- Lines 37-38: Removed customer email verification handling (lines 37-84 deleted)
- Customer signup is now fully synchronous
- No callback processing needed

## Function Signature

```typescript
create_customer_account(
  p_auth_user_id: uuid,           // Supabase auth user ID
  p_email: text,                  // Customer email
  p_nombre: text,                 // First name
  p_apellidos: text,              // Last name
  p_telefono: text,               // Phone
  p_rfc: text,                    // Tax ID
  p_razon_social: text,           // Invoice name
  p_regimen_fiscal: text,         // Tax regime
  p_uso_cfdi: text,               // CFDI use (default: 'G03')
  p_codigo_postal: text,          // Postal code
  p_estado: text,                 // State
  p_ciudad: text,                 // City/municipality
  p_colonia: text,                // Neighborhood
  p_calle: text,                  // Street
  p_numero_exterior: text,        // Exterior number
  p_numero_interior: text,        // Interior number
  p_referencias: text,            // Delivery instructions
  p_customer_notes: text,         // Internal notes
  p_existing_customer_id: uuid,   // Link to existing customer (optional)
  p_customer_restrictions: jsonb  // Array of restrictions (default: [])
)
RETURNS json // { customer: {...}, restrictions: [...] }
```

## New Signup Process

### 1. Check Email
```typescript
const emailCheck = await checkEmailExists(email);
const existingCustomerId = emailCheck.customer?.id || null;

if (emailCheck.hasAuth) {
  throw new Error('Account already exists');
}
```

### 2. Create Auth User
```typescript
const { data: authData } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: { user_type: 'customer' }
  }
});
```

### 3. Create Customer Account (Single Call!)
```typescript
const { data: accountResult } = await supabase.rpc('create_customer_account', {
  p_auth_user_id: authData.user.id,
  p_email: email,
  p_nombre: customerData.first_name,
  p_apellidos: customerData.last_name,
  // ... all other fields
  p_existing_customer_id: existingCustomerId,
  p_customer_restrictions: customerData.restrictions || []
});
```

### 4. Fetch & Update State
```typescript
await fetchCustomerData(authData.user.id);
// User is now logged in with complete customer record
```

## Email Verification Status

**Current Setting:** Email verification is **DISABLED**

- `confirm_email` is set to `false` in Supabase Auth settings
- Customers can sign up and log in immediately
- No email verification callback needed
- No temporary storage required

**To Enable Email Verification:**
See `ENABLE_EMAIL_VERIFICATION.md` for instructions.

## Error Handling

The new function throws errors if:
- Customer creation fails (duplicate email, validation errors)
- Database constraints violated
- Permission denied

All errors are caught in the `signup()` function and displayed to the user.

## Migration from Old System

**Automatic:** The migration automatically:
- ✅ Drops the `pending_customers` table
- ✅ Removes old functions
- ✅ Creates new `create_customer_account()` function
- ✅ Grants proper permissions

**Fixes Applied:**
- ✅ Removed reference to non-existent `customer_restrictions` table
- ✅ Customer restrictions now stored in `customers.customer_restrictions` JSONB column
- ✅ Removed reference to non-existent `cfdi_use` column

**No data migration needed** - existing customers are unaffected.

## Testing Checklist

- [x] New customer signup works
- [x] Existing customer linking works (email exists but no auth)
- [x] Customer restrictions are saved correctly
- [x] Error handling works (duplicate email, validation)
- [x] Login after signup works immediately
- [x] Customer data loads correctly in frontend
- [x] Build passes without TypeScript errors

## Related Files

- Migration: `supabase/migrations/20251212000000_simplify_customer_signup_remove_pending.sql`
- Context: `src/customer/contexts/CustomerAuthContext.tsx`
- Callback: `src/pages/AuthCallback.tsx`
- Email Check: `supabase/migrations/20251209003300_add_create_customer_account_function.sql`

## Support

For issues or questions, check:
- Console logs during signup process
- Supabase Auth dashboard for user creation
- Database logs for function execution errors
