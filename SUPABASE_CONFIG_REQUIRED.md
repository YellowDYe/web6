# 🚨 URGENT: Supabase Dashboard Configuration Required

## Problem
Your email links are redirecting to `https://sistema.holadieta.mx/auth` which doesn't exist (404 error). This is because the Supabase dashboard is configured with the wrong redirect URL.

## Solution
Update your Supabase dashboard settings (takes 5 minutes).

---

## Step-by-Step Configuration

### 1. Access Supabase Dashboard
- Go to: https://supabase.com/dashboard
- Login with your credentials
- Select project: **hkpjbcovnrckihmxqytr**

### 2. Update Site URL
📍 **Location:** Authentication → URL Configuration

- Find the **Site URL** field
- Change it to: `https://sistema.holadieta.mx`
- Click **Save**

### 3. Add Redirect URLs
📍 **Location:** Authentication → URL Configuration (same page)

- Scroll down to **Redirect URLs** section
- Click **Add URL** and add each of these:
  - `https://sistema.holadieta.mx/reset-password`
  - `https://sistema.holadieta.mx/auth`
- Click **Save**

### 4. Update Email Template
📍 **Location:** Authentication → Email Templates

- Click on **Reset Password** template
- Find the line with the confirmation URL (looks something like):
  ```
  {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
  ```

- **Replace it with:**
  ```
  {{ .SiteURL }}/reset-password#access_token={{ .Token }}&type=recovery
  ```

- Click **Save template**

### 5. Test Configuration
1. Go to your login page: `https://sistema.holadieta.mx`
2. Click "¿Olvidaste tu contraseña?"
3. Enter your email address
4. Check your email
5. The link should now point to: `https://sistema.holadieta.mx/reset-password`
6. Click the link - it should work!

---

## Quick Checklist

- [ ] Site URL set to: `https://sistema.holadieta.mx`
- [ ] Redirect URLs include: `/reset-password` and `/auth`
- [ ] Email template uses: `/reset-password#access_token=...`
- [ ] Tested password reset email
- [ ] Link in email points to `/reset-password` (not `/auth`)
- [ ] Clicking link works (no 404 error)

---

## Common Mistakes to Avoid

❌ Don't use `/auth/confirm` in the email template
✅ Use `/reset-password#access_token=...`

❌ Don't forget the `#` (hash) before `access_token`
✅ Make sure it's: `/reset-password#access_token=`

❌ Don't use `{{ .TokenHash }}`
✅ Use `{{ .Token }}`

---

## What Changed in the Code

The application now has:
1. ✅ `/auth` route that catches old redirect links
2. ✅ `/reset-password` route that properly handles password recovery
3. ✅ Fixed force password change redirect loop
4. ✅ Better error messages and user feedback

All code changes are complete and deployed. The only remaining step is updating the Supabase dashboard configuration.

---

## Need Help?

If you're having trouble finding these settings:
1. Make sure you're logged into the correct Supabase project
2. Look for the left sidebar navigation
3. Click on "Authentication" (shield icon)
4. You should see tabs for "Users", "Providers", "Policies", "Email Templates", etc.

---

**Status:** ⏳ Waiting for Supabase dashboard configuration
**Priority:** 🔴 HIGH - Email links won't work until this is done
**Time Required:** ⏱️ ~5 minutes
