# Google OAuth Testing Checklist

Use this checklist to verify your Google OAuth configuration is working correctly.

## Pre-Testing Verification

Before testing the OAuth flow, verify these configurations:

### Google Cloud Console
```
☐ OAuth 2.0 Client ID created
☐ Authorized JavaScript origins include:
  - https://your-production-domain.com
  - https://hkpjbcovnrckihmxqytr.supabase.co
☐ Authorized redirect URIs include:
  - https://hkpjbcovnrckihmxqytr.supabase.co/auth/v1/callback
  - https://your-production-domain.com/
☐ OAuth consent screen configured
☐ Test users added (if still in testing mode)
```

### Supabase Dashboard
```
☐ Google provider enabled
☐ Client ID and Secret from Google entered
☐ Site URL set to production domain
☐ Redirect URLs include production domain with /**
☐ Database trigger 'handle_new_auth_user' is enabled
```

### Application Environment
```
☐ VITE_SITE_URL environment variable set to production URL
☐ Application rebuilt after setting environment variable
☐ New build deployed to production
```

---

## Testing Procedure

### Test 1: Verify Environment Variable

**Location:** Production site, browser console

**Steps:**
1. Go to your production site
2. Open browser developer tools (F12)
3. Go to Console tab
4. Type: `import.meta.env.VITE_SITE_URL`
5. Press Enter

**Expected Result:**
```
"https://your-production-domain.com"
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 2: Check OAuth Button Visibility

**Location:** Production site, login page

**Steps:**
1. Go to your production site login page
2. Look for "Continuar con Google" button
3. Verify it's visible and styled correctly

**Expected Result:**
- Button is visible
- Button shows Google Chrome icon
- Button text: "Continuar con Google"

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 3: Initiate OAuth Flow

**Location:** Production site, login page

**Steps:**
1. Clear browser cache and cookies (Ctrl+Shift+Delete)
2. Open developer tools (F12) and go to Console tab
3. Click "Continuar con Google" button
4. Watch console output

**Expected Console Output:**
```
Attempting Google login...
OAuth redirect URL: https://your-production-domain.com/
Google OAuth initiated
```

**Expected Behavior:**
- Redirected to Google's login page
- URL starts with https://accounts.google.com

**Status:** ☐ Pass ☐ Fail

**If Failed, Error Message:**
_______________________________________________________

---

### Test 4: Google Login Page

**Location:** Google's login page

**Steps:**
1. Select a Google account or enter credentials
2. Review permissions requested
3. Click "Continue" or "Allow"

**Expected Behavior:**
- Google login page loads without errors
- App name shows as "Hola Dieta"
- Permissions requested are reasonable
- No "Error 400: redirect_uri_mismatch" message

**Status:** ☐ Pass ☐ Fail

**If Failed, Error Message:**
_______________________________________________________

---

### Test 5: Redirect Back to App

**Location:** Production site

**Steps:**
1. After Google authentication completes
2. Watch for redirect back to your app
3. Check browser console for messages

**Expected Console Output:**
```
Auth state changed: SIGNED_IN
Supabase user authenticated: [user-id]
User email: [email]
App user query result: { appUser: {...}, error: null }
User found in database: [email]
User role: ADMIN
Permissions loaded: [...]
```

**Expected Behavior:**
- Redirected back to your production domain
- Login page disappears
- Dashboard or home page loads
- User is logged in

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 6: User Data in Supabase

**Location:** Supabase Dashboard

**Steps:**
1. Go to https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/auth/users
2. Find the user who just logged in
3. Click on the user to view details
4. Check auth.users table record

**Expected Data in auth.users:**
```
☐ ID: [UUID]
☐ Email: [user@gmail.com]
☐ Email confirmed: true
☐ Provider: google
☐ Created at: [recent timestamp]
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 7: App User Record Creation

**Location:** Supabase Dashboard, SQL Editor

**Steps:**
1. Go to https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/sql/new
2. Run this query:
```sql
SELECT
  au.*,
  ur.role_name
FROM app_users au
LEFT JOIN user_roles ur ON au.role_id = ur.id
WHERE au.email = 'user@gmail.com';
```
(Replace with actual email)

**Expected Result:**
```
☐ Record exists in app_users
☐ auth_user_id matches auth.users ID
☐ email matches
☐ full_name is populated
☐ role_name is 'ADMIN' or appropriate role
☐ migrated_to_supabase_at is NULL (new OAuth user)
☐ temp_password_set is false
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 8: User Permissions

**Location:** Production site, logged in

**Steps:**
1. After successful login, navigate to different pages
2. Try to access admin features
3. Check browser console for permission-related messages

**Expected Behavior:**
```
☐ Can access dashboard
☐ Can view appropriate menu items
☐ Permission gates work correctly
☐ No "unauthorized" errors
☐ Console shows: "Permissions loaded: [array of permissions]"
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 9: Logout and Re-login

**Location:** Production site

**Steps:**
1. Click logout button
2. Verify you're logged out
3. Click "Continuar con Google" again
4. Should auto-login without re-authentication

**Expected Behavior:**
```
☐ Logout successful
☐ Redirected to login page
☐ Click Google button
☐ Auto-logged in (no Google prompt if still logged into Google)
☐ Redirected back to dashboard
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

### Test 10: Multiple Accounts

**Location:** Production site

**Steps:**
1. Test with 2-3 different Google accounts
2. Verify each creates separate user records
3. Check permissions are assigned correctly

**Expected Behavior:**
```
☐ Account 1 logs in successfully
☐ Account 1 appears in Supabase users
☐ Account 2 logs in successfully
☐ Account 2 appears in Supabase users
☐ Each user has separate app_users record
☐ Each user has appropriate permissions
```

**Status:** ☐ Pass ☐ Fail

**Notes:**
_______________________________________________________

---

## Common Issues and Solutions

### Issue: redirect_uri_mismatch Error

**Symptoms:**
- Error 400 on Google's page
- Message: "redirect_uri_mismatch"

**Debug Steps:**
1. Check Google Cloud Console → Authorized redirect URIs
2. Verify exactly: `https://hkpjbcovnrckihmxqytr.supabase.co/auth/v1/callback`
3. Check for typos, extra spaces, or incorrect protocol (http vs https)
4. Wait 5-10 minutes after making changes
5. Clear browser cache completely

**Resolution:**
☐ Fixed ☐ Still investigating

---

### Issue: Environment Variable Undefined

**Symptoms:**
- Console shows `import.meta.env.VITE_SITE_URL` as undefined
- OAuth redirect URL shows as undefined or localhost

**Debug Steps:**
1. Verify environment variable is set in deployment platform
2. Check variable name is exactly `VITE_SITE_URL`
3. Verify you triggered a new deployment after setting variable
4. Check build logs for environment variable inclusion

**Resolution:**
☐ Fixed ☐ Still investigating

---

### Issue: User Not Created in app_users

**Symptoms:**
- User exists in auth.users
- User does NOT exist in app_users
- Can't access dashboard

**Debug Steps:**
1. Check Database → Functions → handle_new_auth_user
2. Check Database → Triggers → on_auth_user_created
3. Run in SQL Editor:
```sql
SELECT * FROM pg_stat_user_functions
WHERE funcname = 'handle_new_auth_user';
```
4. Check logs for trigger errors

**Resolution:**
☐ Fixed ☐ Still investigating

---

### Issue: Login Works but Access Denied

**Symptoms:**
- Login successful
- Redirected back to app
- "Access Denied" or similar error
- Can't view any pages

**Debug Steps:**
1. Check RLS policies on app_users table
2. Verify user role is assigned
3. Check permissions table has records
4. Run in SQL Editor:
```sql
SELECT * FROM user_role_permissions
WHERE role_id = (
  SELECT role_id FROM app_users WHERE email = 'user@gmail.com'
);
```

**Resolution:**
☐ Fixed ☐ Still investigating

---

## Production Readiness Checklist

Before considering OAuth production-ready:

### Functionality
```
☐ OAuth login works consistently
☐ Multiple accounts can log in
☐ Users are created in both auth.users and app_users
☐ Permissions are assigned correctly
☐ Logout and re-login work
☐ No console errors during OAuth flow
☐ Proper error handling for failed logins
```

### Security
```
☐ Using HTTPS in production (not HTTP)
☐ OAuth consent screen properly configured
☐ Only necessary permissions requested
☐ Rate limiting enabled in Supabase
☐ RLS policies enforce user isolation
☐ Client secrets not exposed in frontend
☐ Authorized origins limited to known domains
```

### Monitoring
```
☐ Supabase auth logs reviewed regularly
☐ Failed login attempts monitored
☐ User creation process verified
☐ Error tracking in place (optional but recommended)
```

### Documentation
```
☐ Production domain documented
☐ OAuth credentials stored securely
☐ Backup admin access method available
☐ Rollback plan in place
☐ Team aware of OAuth configuration
```

---

## Test Results Summary

**Test Date:** _____________

**Tester:** _____________

**Production URL:** _____________

**Overall Status:** ☐ All Pass ☐ Some Failures ☐ Major Issues

**Tests Passed:** ____ / 10

**Critical Issues Found:**
_______________________________________________________
_______________________________________________________
_______________________________________________________

**Non-Critical Issues:**
_______________________________________________________
_______________________________________________________
_______________________________________________________

**Action Items:**
_______________________________________________________
_______________________________________________________
_______________________________________________________

**Sign-off:** ☐ Ready for Production ☐ Needs Work

---

## Quick Reference URLs

- **Production Site:** https://your-production-domain.com
- **Supabase Dashboard:** https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr
- **Supabase Auth Users:** https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/auth/users
- **Supabase SQL Editor:** https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/sql/new
- **Google Cloud Console:** https://console.cloud.google.com
- **OAuth Credentials:** https://console.cloud.google.com/apis/credentials

---

## Emergency Contacts

**If Critical Issue Found:**
1. Disable Google OAuth in Supabase (Authentication → Providers)
2. Document the issue
3. Check documentation: GOOGLE_OAUTH_SETUP.md
4. Review logs in Supabase Dashboard

**Support Resources:**
- Supabase Documentation: https://supabase.com/docs/guides/auth
- Google OAuth Documentation: https://developers.google.com/identity/protocols/oauth2
- Project Documentation: See DEPLOYMENT_GUIDE.md

---

Good luck with testing! 🧪
