# Quick Test Guide - Invitation Acceptance Fix

## 🎯 Quick Test (5 minutes)

### Step 1: Access the Existing Invitation
There's currently 1 pending invitation in the system:
- **Email**: yellowdyemx@gmail.com
- **Role**: STAFF (Personal)
- **Status**: Pending
- **Expires**: November 1, 2025

### Step 2: Test the Registration Flow

1. **Get the invitation link from email** or generate it manually:
   ```
   https://sistema.holadieta.mx/accept-invitation?token=[invitation_token]
   ```

2. **Open the link** in a browser

3. **Choose "Crear cuenta con contraseña"**

4. **Fill the form**:
   - Nombre completo: Test User
   - Contraseña: TestPass123!
   - Confirmar: TestPass123!

5. **Click "Crear Cuenta"**

6. **Expected Result**:
   - ✅ Success message appears
   - ✅ Redirected to dashboard in 2.5 seconds
   - ✅ User is logged in with STAFF role

### Step 3: Verify in Database

Run in Supabase SQL Editor:
```sql
-- Check if user was created correctly
SELECT
  au.email,
  au.id as auth_id,
  ap.user_id,
  ap.full_name,
  ap.role_id,
  ap.invitation_accepted_at
FROM auth.users au
JOIN app_users ap ON ap.auth_user_id = au.id
WHERE au.email = 'yellowdyemx@gmail.com';

-- Check invitation was marked as accepted
SELECT
  invitation_id,
  email,
  accepted_at,
  accepted_by_auth_id
FROM user_invitations
WHERE email = 'yellowdyemx@gmail.com';
```

## 🔍 What to Look For

### Success Indicators
- ✅ No error messages during registration
- ✅ Success screen with checkmark
- ✅ Automatic redirect to dashboard
- ✅ User can see their role-appropriate menu items
- ✅ No console errors in browser

### Browser Console Logs (Expected)
```
Starting user registration with password...
Email: yellowdyemx@gmail.com
Full name: Test User
Auth user created successfully: [uuid]
Verifying app_users record creation...
App user found: USR[number]
Registration completed successfully!
```

### If Recovery Kicks In (Also OK)
```
Supabase signup error: Database error saving new user
Database error detected - attempting fallback recovery...
Recovery result: {success: true, ...}
Successfully recovered from database error!
User ID: USR[number]
```

## 🐛 Troubleshooting

### Error: "Database error saving new user"
**What It Means**: The automatic recovery should handle this
**What to Do**:
- Check console logs for recovery attempt
- Wait for the "Success" message
- If it fails after recovery, check database manually

### Error: "No valid invitation found"
**What It Means**: Invitation expired, accepted, or doesn't exist
**What to Do**:
```sql
-- Check invitation status
SELECT * FROM user_invitations WHERE email = 'yellowdyemx@gmail.com';

-- Create new invitation if needed
-- (Use Admin panel or run invitation creation query)
```

### Manual Recovery (If Needed)
```sql
-- Run this if user is stuck
SELECT * FROM complete_user_registration('yellowdyemx@gmail.com');

-- Check result - should return:
-- {success: true, message: "...", user_id: "USR...", ...}
```

## 📊 System Health Check

Before testing, verify system is healthy:
```sql
SELECT * FROM get_invitation_system_health();
```

Expected results:
- ✅ Trigger Status: OK
- ✅ Orphaned Auth Users: 0
- ✅ Pending Invitations: 1+

## 🎨 Test Different Scenarios

### Scenario A: Normal Flow (Happy Path)
✅ Already covered in Quick Test above

### Scenario B: Trigger Fails (Recovery Test)
This happens automatically if database has issues. The system will:
1. Detect the error
2. Wait 2 seconds
3. Call recovery function
4. Complete registration
5. Sign in user
6. Show success

You'll see in console:
```
Database error detected - attempting fallback recovery...
Recovery result: {success: true}
Successfully recovered from database error!
```

### Scenario C: Existing User
Test what happens if email already has account:
1. Try to register again with same email
2. Should show error: "Este correo ya tiene una cuenta..."
3. No duplicate records created

## ✅ Definition of Done

Test is successful if:
1. ✅ User can register without errors
2. ✅ User appears in both `auth.users` and `app_users`
3. ✅ Invitation marked as `accepted_at` with timestamp
4. ✅ User automatically logged in
5. ✅ User has correct role permissions
6. ✅ No orphaned records in database

## 🚀 Ready to Test!

**Everything is ready to go. Just need to:**
1. Get the invitation link
2. Follow Step 2 above
3. Verify success
4. Report any issues

**Estimated Time**: 5 minutes
**Risk Level**: Low (multiple safety nets in place)
**Rollback**: Not needed (backwards compatible)
