# Production Deployment Guide - Google OAuth Fix

This guide will help you deploy the Google OAuth fix to your production environment.

## Prerequisites Completed

✅ Google Cloud Console OAuth credentials configured
✅ Supabase Authentication settings configured
✅ Code changes implemented and built successfully

---

## What You Need to Deploy

### 1. Your Production Domain URL

You need to know your production domain URL. Examples:
- `https://holadieta.com`
- `https://app.holadieta.com`
- `https://holadieta.netlify.app`
- `https://holadieta.vercel.app`

**Important:** Use the EXACT URL where users access your application.

---

## Deployment Steps by Platform

Choose the section that matches your hosting platform:

### Option A: Netlify

#### Step 1: Set Environment Variable
1. Go to https://app.netlify.com
2. Select your Hola Dieta site
3. Go to **Site settings** → **Build & deploy** → **Environment**
4. Click **Add a variable** or **Edit variables**
5. Add:
   ```
   Key: VITE_SITE_URL
   Value: https://your-production-domain.com
   ```
   (Replace with your actual domain)
6. Click **Save**

#### Step 2: Deploy
```bash
# From your local project directory
npm run build
netlify deploy --prod
```

Or push to your connected Git repository to trigger automatic deployment.

---

### Option B: Vercel

#### Step 1: Set Environment Variable
1. Go to https://vercel.com/dashboard
2. Select your Hola Dieta project
3. Go to **Settings** → **Environment Variables**
4. Add:
   ```
   Name: VITE_SITE_URL
   Value: https://your-production-domain.com
   ```
   (Replace with your actual domain)
5. Select environments: **Production**
6. Click **Save**

#### Step 2: Deploy
```bash
# From your local project directory
npm run build
vercel --prod
```

Or push to your connected Git repository to trigger automatic deployment.

---

### Option C: Custom Server / VPS

#### Step 1: Update Production .env File

SSH into your server and update your `.env` file:

```bash
ssh user@your-server.com
cd /path/to/holadieta
nano .env
```

Add or update:
```bash
VITE_SITE_URL=https://your-production-domain.com
```

Save the file (Ctrl+X, Y, Enter in nano).

#### Step 2: Rebuild and Restart

```bash
# Install dependencies (if needed)
npm install

# Build the project
npm run build

# Restart your application server
# This depends on your setup, examples:
pm2 restart holadieta
# or
systemctl restart holadieta
# or
docker-compose restart
```

---

### Option D: Docker Deployment

#### Step 1: Update docker-compose.yml or Dockerfile

Add environment variable to your docker-compose.yml:

```yaml
version: '3.8'
services:
  app:
    build: .
    environment:
      - VITE_SITE_URL=https://your-production-domain.com
    ports:
      - "80:80"
```

Or pass it when running the container:

```bash
docker run -e VITE_SITE_URL=https://your-production-domain.com your-image
```

#### Step 2: Rebuild and Restart

```bash
docker-compose down
docker-compose build
docker-compose up -d
```

---

## Verification Steps

After deployment, verify the fix is working:

### 1. Check Environment Variable is Set

Open your production site and check the browser console:
1. Press **F12** to open developer tools
2. Go to **Console** tab
3. Type: `import.meta.env.VITE_SITE_URL`
4. Press Enter
5. It should show your production domain URL

### 2. Test Google OAuth Login

1. Go to your production site
2. Click **Continuar con Google** button
3. You should see Google's login page
4. After login, you should be redirected back to your app
5. You should be logged in successfully

**Expected behavior:**
- ✅ No "Error 400: redirect_uri_mismatch" message
- ✅ Successful redirect to Google login page
- ✅ Successful redirect back to your app
- ✅ User is logged in and can access dashboard

### 3. Check Browser Console for Errors

With developer tools open (F12):
1. Go to **Console** tab
2. Click **Continuar con Google**
3. You should see:
   ```
   Attempting Google login...
   OAuth redirect URL: https://your-production-domain.com/
   Google OAuth initiated
   ```
4. After redirect, check for:
   ```
   Auth state changed: SIGNED_IN
   User found in database: user@email.com
   ```

### 4. Verify in Supabase Dashboard

1. Go to https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/auth/users
2. After successful login, you should see the new user appear
3. Check that `auth_user_id` is populated
4. Verify user role is assigned correctly

---

## Troubleshooting Production Issues

### Issue: Still seeing "redirect_uri_mismatch"

**Possible causes:**
1. Environment variable not set correctly
2. App not rebuilt after setting environment variable
3. Browser cache showing old version

**Solutions:**
```bash
# 1. Verify environment variable
# Check your platform's dashboard or server .env file

# 2. Clear build cache and rebuild
rm -rf dist node_modules/.vite
npm run build

# 3. Hard refresh browser
# Press Ctrl+Shift+R (Windows/Linux)
# Press Cmd+Shift+R (Mac)
```

### Issue: Environment Variable Shows as undefined

**This means the environment variable wasn't set before building.**

**Solution:**
1. Set `VITE_SITE_URL` in your deployment platform
2. Trigger a new build (redeploy)
3. Vite only includes environment variables at build time

### Issue: Login Works but User Can't Access App

**Check database trigger:**

```sql
-- Run this in Supabase SQL Editor
SELECT * FROM auth.users
WHERE email = 'user@email.com';

SELECT * FROM app_users
WHERE email = 'user@email.com';
```

If user exists in `auth.users` but not in `app_users`, the trigger isn't working.

**Fix:**
1. Go to Supabase Dashboard → Database → Functions
2. Find `handle_new_auth_user` function
3. Verify it's enabled and has no errors
4. Check trigger `on_auth_user_created` is enabled

### Issue: OAuth Works Locally but Not in Production

**Common causes:**
1. Production domain not added to Google OAuth authorized origins
2. Supabase redirect URLs don't include production domain
3. Mixed HTTP/HTTPS (production should always use HTTPS)

**Solution:**
1. Double-check all URLs in Google Cloud Console match production
2. Verify Supabase redirect URLs include `https://your-domain.com/**`
3. Ensure `VITE_SITE_URL` uses `https://` not `http://`

---

## Post-Deployment Checklist

After successful deployment, verify:

```
☐ Environment variable VITE_SITE_URL is set in production
☐ Application has been rebuilt and redeployed
☐ Google OAuth login button appears on login page
☐ Clicking button redirects to Google login page
☐ After Google login, user is redirected back to app
☐ User can access the dashboard
☐ No errors in browser console
☐ New users appear in Supabase auth.users table
☐ New users appear in app_users table with correct role
☐ User permissions load correctly
```

---

## Rollback Plan

If something goes wrong and you need to rollback:

### Quick Disable Google OAuth

In Supabase Dashboard:
1. Go to Authentication → Providers
2. Find Google provider
3. Toggle **OFF** "Enable Sign in with Google"
4. Click Save

This will hide the Google login button without affecting existing users.

### Revert Code Changes

```bash
# If you committed the changes
git revert HEAD

# Rebuild and redeploy
npm run build
# Deploy using your platform's method
```

---

## Security Reminders

- ✅ Never commit `.env` file with production values to Git
- ✅ Use HTTPS in production (not HTTP)
- ✅ Keep Google OAuth Client Secret secure
- ✅ Regularly review authorized users in Supabase dashboard
- ✅ Monitor auth logs for suspicious activity
- ✅ Set up rate limiting in Supabase (already configured)

---

## Production Environment Variables Reference

Your production environment should have these set:

```bash
# Required for Supabase connection
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Required for Google OAuth (NEW - added for this fix)
VITE_SITE_URL=https://your-production-domain.com

# Optional: PayPal (if using payment features)
VITE_PAYPAL_CLIENT_ID=your_paypal_client_id
VITE_PAYPAL_CLIENT_SECRET=your_paypal_secret
VITE_PAYPAL_BASE_URL=https://api-m.paypal.com
```

**Note:** Never include `VITE_SUPABASE_SERVICE_ROLE_KEY` in your frontend. It should only be used in backend/server-side code.

---

## Support and Next Steps

### If Deployment Succeeds:

1. Test with multiple user accounts
2. Monitor Supabase auth logs for any issues
3. Consider setting up error tracking (Sentry, LogRocket, etc.)
4. Document your production domain for future reference

### If You Need Help:

1. Check browser console for specific error messages
2. Check Supabase logs: Dashboard → Logs → Auth logs
3. Verify all configuration steps in `GOOGLE_OAUTH_SETUP.md`
4. Review Supabase configuration in `SUPABASE_AUTH_CONFIGURATION.md`

### Useful Commands:

```bash
# Check build output includes your environment variable
npm run build && cat dist/assets/index-*.js | grep -o "VITE_SITE_URL"

# Test production build locally
npm run build && npm run preview

# View production logs (platform specific)
netlify logs
# or
vercel logs
```

---

## Success Indicators

Your deployment is successful when:

✅ Users can click "Continuar con Google" without errors
✅ Google login completes and redirects back correctly
✅ Users are created in both auth.users and app_users tables
✅ Users can access the dashboard after login
✅ No console errors related to OAuth
✅ Browser console shows correct redirect URL with production domain

---

**Remember:** After setting environment variables, you MUST rebuild and redeploy your application. Environment variables are baked into the build at build-time, not runtime.

Good luck with your deployment! 🚀
