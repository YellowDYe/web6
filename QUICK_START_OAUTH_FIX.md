# Quick Start - Deploy Google OAuth Fix

## 🚀 You're Almost Done!

The code changes are complete. Follow these 3 simple steps to get Google OAuth working in production.

---

## Step 1: Tell Me Your Production Domain (1 minute)

What's your production URL? For example:
- `https://holadieta.com`
- `https://app.holadieta.com`
- `https://holadieta.netlify.app`
- `https://holadieta.vercel.app`

**Your production domain:** `_________________________`

---

## Step 2: Set Environment Variable (2 minutes)

### If you're using Netlify:
1. Go to https://app.netlify.com
2. Select your site → **Site settings** → **Environment**
3. Click **Add a variable**
4. Set: `VITE_SITE_URL` = `your-production-domain`
5. Click **Save**
6. Go to **Deploys** → **Trigger deploy**

### If you're using Vercel:
1. Go to https://vercel.com/dashboard
2. Select project → **Settings** → **Environment Variables**
3. Add: `VITE_SITE_URL` = `your-production-domain`
4. Select **Production** environment
5. Click **Save**
6. Go to **Deployments** → Redeploy latest

### If you're using a custom server:
```bash
ssh user@your-server
cd /path/to/holadieta
echo 'VITE_SITE_URL=https://your-production-domain.com' >> .env
npm run build
pm2 restart holadieta  # or your restart command
```

---

## Step 3: Test It! (3 minutes)

1. Go to your production site
2. Open browser console (F12)
3. Type: `import.meta.env.VITE_SITE_URL`
4. Should show your production domain ✓

5. Click **"Continuar con Google"**
6. Log in with your Google account
7. Should redirect back and log you in ✓

**If it works:** 🎉 You're done!

**If it doesn't work:** See troubleshooting below

---

## Troubleshooting

### Still getting "redirect_uri_mismatch"?

**Most common cause:** Environment variable set but app not rebuilt

**Fix:**
1. Verify variable is set in your platform
2. Trigger a NEW deployment/build
3. Wait for build to complete
4. Clear browser cache (Ctrl+Shift+R)
5. Try again

### Environment variable shows as undefined?

**This means the app wasn't rebuilt after setting the variable.**

**Fix:** Trigger a new deployment in your platform

### Need more help?

Check these detailed guides:
- `OAUTH_FIX_SUMMARY.md` - Overview of everything
- `DEPLOYMENT_GUIDE.md` - Detailed deployment instructions
- `OAUTH_TESTING_CHECKLIST.md` - Complete testing guide

---

## What Was Changed?

**Code:** Updated `src/hooks/useAuth.tsx` to use `VITE_SITE_URL` environment variable

**Why:** OAuth needs a consistent redirect URL. Production domain is different from localhost.

**Configuration completed:**
- ✅ Google Cloud Console OAuth settings
- ✅ Supabase authentication configuration
- ✅ Database triggers for user creation

**What you need to do:**
- ⏳ Set `VITE_SITE_URL` to your production domain
- ⏳ Deploy the new code
- ⏳ Test the OAuth flow

---

## After Deployment Checklist

```
☐ Environment variable VITE_SITE_URL is set
☐ New deployment triggered and completed
☐ Tested: console.log(import.meta.env.VITE_SITE_URL) shows production domain
☐ Clicked "Continuar con Google" button
☐ Successfully logged in with Google account
☐ User appears in Supabase auth.users table
☐ User appears in app_users table
☐ Can access dashboard after login
☐ No errors in browser console
```

---

## One-Liner Commands by Platform

**Netlify:**
```bash
netlify env:set VITE_SITE_URL "https://your-domain.com" && netlify deploy --prod
```

**Vercel:**
```bash
vercel env add VITE_SITE_URL production
# Enter your domain when prompted
vercel --prod
```

**Railway:**
```bash
railway variables set VITE_SITE_URL=https://your-domain.com
```

**Custom Server:**
```bash
cd /path/to/holadieta && echo 'VITE_SITE_URL=https://your-domain.com' >> .env && npm run build && pm2 restart holadieta
```

---

## Expected Results

### Before Fix:
- ❌ Click Google login → Error 400: redirect_uri_mismatch
- ❌ Can't log in with Google
- ❌ Users frustrated

### After Fix:
- ✅ Click Google login → Redirects to Google
- ✅ Login successful → Redirects back to app
- ✅ User logged in and can access dashboard
- ✅ Users happy

---

## Quick Reference

**Your Supabase Project:** https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr

**Auth Users:** https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/auth/users

**Environment Variable Needed:**
```
VITE_SITE_URL=https://your-production-domain.com
```

**Documentation Files:**
- `OAUTH_FIX_SUMMARY.md` - Complete overview
- `DEPLOYMENT_GUIDE.md` - Detailed deployment steps
- `PRODUCTION_ENV_SETUP.md` - Environment variable guide
- `GOOGLE_OAUTH_SETUP.md` - Google configuration (already done ✓)
- `SUPABASE_AUTH_CONFIGURATION.md` - Supabase config (already done ✓)
- `OAUTH_TESTING_CHECKLIST.md` - Testing procedures

---

## Success! Now What?

Once OAuth is working:

1. **Test with multiple accounts** - Make sure different users can log in
2. **Monitor Supabase logs** - Check for any authentication issues
3. **Celebrate** - You fixed a production issue! 🎉

---

## Still Need Help?

1. Check browser console for specific error messages
2. Review `OAUTH_FIX_SUMMARY.md` for detailed explanation
3. Use `OAUTH_TESTING_CHECKLIST.md` to verify each step
4. Check Supabase auth logs for backend errors

---

**Remember:** You MUST set the environment variable AND redeploy for this to work!

**Time estimate:** 5-10 minutes total

**Difficulty:** Easy - just set one environment variable and deploy

Good luck! You've got this! 💪
