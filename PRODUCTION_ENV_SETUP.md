# Production Environment Variables Setup Guide

Quick reference for setting up environment variables in different hosting platforms.

## What You Need

Your production domain URL. For example:
- `https://holadieta.com`
- `https://app.holadieta.com`
- Or whatever domain your app is hosted on

---

## Platform-Specific Instructions

### Netlify

**Via Web Interface:**
1. Log in to https://app.netlify.com
2. Select your site
3. Go to **Site settings** → **Build & deploy** → **Environment**
4. Click **Add a variable**
5. Add variable:
   - **Key:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
6. Click **Save**
7. Go to **Deploys** tab
8. Click **Trigger deploy** → **Deploy site**

**Via Netlify CLI:**
```bash
netlify env:set VITE_SITE_URL "https://your-production-domain.com"
netlify deploy --prod
```

**Via netlify.toml file:**
```toml
[build.environment]
  VITE_SITE_URL = "https://your-production-domain.com"
```

---

### Vercel

**Via Web Interface:**
1. Log in to https://vercel.com/dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Add new variable:
   - **Name:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
   - **Environment:** Production ✓
5. Click **Save**
6. Go to **Deployments** tab
7. Click **...** on latest deployment → **Redeploy**

**Via Vercel CLI:**
```bash
vercel env add VITE_SITE_URL production
# When prompted, enter: https://your-production-domain.com
vercel --prod
```

**Via vercel.json file:**
```json
{
  "env": {
    "VITE_SITE_URL": "https://your-production-domain.com"
  }
}
```

---

### Railway

**Via Web Interface:**
1. Log in to https://railway.app
2. Select your project
3. Click on your service
4. Go to **Variables** tab
5. Click **New Variable**
6. Add:
   - **Key:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
7. Click **Add**
8. Railway will automatically redeploy

**Via Railway CLI:**
```bash
railway variables set VITE_SITE_URL=https://your-production-domain.com
```

---

### Render

**Via Web Interface:**
1. Log in to https://dashboard.render.com
2. Select your web service
3. Go to **Environment** tab
4. Click **Add Environment Variable**
5. Add:
   - **Key:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
6. Click **Save Changes**
7. Render will automatically redeploy

---

### Heroku

**Via Web Interface:**
1. Log in to https://dashboard.heroku.com
2. Select your app
3. Go to **Settings** tab
4. Click **Reveal Config Vars**
5. Add:
   - **KEY:** `VITE_SITE_URL`
   - **VALUE:** `https://your-production-domain.com`
6. Click **Add**

**Via Heroku CLI:**
```bash
heroku config:set VITE_SITE_URL=https://your-production-domain.com -a your-app-name
```

---

### AWS Amplify

**Via Web Interface:**
1. Log in to AWS Amplify Console
2. Select your app
3. Go to **App settings** → **Environment variables**
4. Click **Manage variables**
5. Add variable:
   - **Variable name:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
6. Click **Save**
7. Go to main page and click **Redeploy this version**

---

### DigitalOcean App Platform

**Via Web Interface:**
1. Log in to DigitalOcean
2. Go to **Apps**
3. Select your app
4. Go to **Settings** → **App-Level Environment Variables**
5. Click **Edit**
6. Add variable:
   - **Key:** `VITE_SITE_URL`
   - **Value:** `https://your-production-domain.com`
7. Click **Save**
8. App will automatically redeploy

---

### Custom Server / VPS

**Method 1: .env file**
```bash
# SSH into your server
ssh user@your-server.com

# Navigate to your app directory
cd /path/to/holadieta

# Edit .env file
nano .env

# Add this line:
VITE_SITE_URL=https://your-production-domain.com

# Save (Ctrl+X, Y, Enter)

# Rebuild the app
npm run build

# Restart your app (depends on your setup)
pm2 restart holadieta
# or
systemctl restart holadieta
```

**Method 2: System environment variables**
```bash
# Add to ~/.bashrc or ~/.profile
export VITE_SITE_URL=https://your-production-domain.com

# Reload
source ~/.bashrc

# Rebuild the app
npm run build
```

**Method 3: Process manager (PM2)**
```bash
# Create ecosystem.config.js
module.exports = {
  apps: [{
    name: 'holadieta',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      VITE_SITE_URL: 'https://your-production-domain.com'
    }
  }]
}

# Start with PM2
pm2 start ecosystem.config.js
```

---

### Docker

**Method 1: docker-compose.yml**
```yaml
version: '3.8'
services:
  app:
    build: .
    environment:
      - VITE_SITE_URL=https://your-production-domain.com
      - VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
      - VITE_SUPABASE_ANON_KEY=your_anon_key
    ports:
      - "80:80"
```

**Method 2: .env file with Docker Compose**
```bash
# Create .env.production
VITE_SITE_URL=https://your-production-domain.com
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    env_file:
      - .env.production
    ports:
      - "80:80"
```

**Method 3: Docker run command**
```bash
docker run -d \
  -e VITE_SITE_URL=https://your-production-domain.com \
  -e VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co \
  -e VITE_SUPABASE_ANON_KEY=your_anon_key \
  -p 80:80 \
  your-image-name
```

---

## Complete Environment Variables List

Here are ALL the environment variables your app needs in production:

### Required Variables:
```bash
# Supabase Connection (Required)
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Production Site URL (Required for OAuth)
VITE_SITE_URL=https://your-production-domain.com
```

### Optional Variables:
```bash
# PayPal Integration (if using payments)
VITE_PAYPAL_CLIENT_ID=your_paypal_client_id
VITE_PAYPAL_CLIENT_SECRET=your_paypal_secret
VITE_PAYPAL_BASE_URL=https://api-m.paypal.com
```

### DO NOT Include in Frontend:
```bash
# NEVER set this in frontend/client environment variables
# Only use in backend/server code
VITE_SUPABASE_SERVICE_ROLE_KEY=xxx
```

---

## Verification

After setting environment variables:

### 1. Verify Variable is Set

**During build (local test):**
```bash
export VITE_SITE_URL=https://your-production-domain.com
npm run build
```

**In production (browser console):**
```javascript
// Open browser console (F12) on your production site
console.log(import.meta.env.VITE_SITE_URL)
// Should output: https://your-production-domain.com
```

### 2. Verify in Build Output

```bash
# After building, check if variable is in the bundle
npm run build
cat dist/assets/index-*.js | grep -i "your-production-domain"
```

If you see your domain in the output, the variable was included correctly.

---

## Common Mistakes

### ❌ Wrong: Setting variable AFTER building
```bash
npm run build  # Variable not set yet
export VITE_SITE_URL=https://your-domain.com  # Too late!
```

### ✅ Correct: Setting variable BEFORE building
```bash
export VITE_SITE_URL=https://your-domain.com
npm run build  # Variable is now included
```

### ❌ Wrong: Not redeploying after setting variable
```
1. Set VITE_SITE_URL in platform dashboard
2. Don't trigger new deployment
3. Variable not in app (old build still running)
```

### ✅ Correct: Redeploy after setting variable
```
1. Set VITE_SITE_URL in platform dashboard
2. Trigger new deployment / redeploy
3. New build includes the variable
```

### ❌ Wrong: Using HTTP instead of HTTPS in production
```bash
VITE_SITE_URL=http://your-domain.com  # Wrong!
```

### ✅ Correct: Always use HTTPS in production
```bash
VITE_SITE_URL=https://your-domain.com  # Correct!
```

---

## Troubleshooting

### Variable shows as undefined in browser

**Cause:** Variable wasn't set before build, or app wasn't rebuilt after setting

**Solution:**
1. Set the variable in your platform
2. Trigger a new deployment/build
3. Clear browser cache (Ctrl+Shift+R)

### OAuth still shows redirect_uri_mismatch

**Cause:** Variable is set but app is using old build

**Solution:**
```bash
# Force a clean rebuild
rm -rf dist node_modules/.vite
npm install
npm run build
# Deploy the new build
```

### Environment variable not working locally

**Cause:** Using production value in development

**Solution:**
Your local `.env` file should use localhost:
```bash
VITE_SITE_URL=http://localhost:5173
```

Only set production URL in your hosting platform's environment variables.

---

## Security Best Practices

1. **Never commit .env files with production values to Git**
   ```bash
   # Add to .gitignore
   .env
   .env.production
   .env.local
   ```

2. **Use different values for different environments**
   - Development: `http://localhost:5173`
   - Staging: `https://staging.your-domain.com`
   - Production: `https://your-domain.com`

3. **Rotate secrets regularly**
   - Update Supabase keys periodically
   - Regenerate PayPal credentials if exposed
   - Update OAuth credentials annually

4. **Use platform secret management**
   - Most platforms encrypt environment variables
   - Don't store secrets in code or version control
   - Use platform-specific secret managers for sensitive data

---

## Quick Copy-Paste Templates

### For Netlify
```bash
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhrcGpiY292bnJja2lobXhxeXRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ0NDc4NTUsImV4cCI6MjA3MDAyMzg1NX0.-pzckKdq5eJ0g0mIxWjSh7qw6uSedDhl8SIdmWn1l10
VITE_SITE_URL=https://your-production-domain.com
```

### For Vercel
```bash
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhrcGpiY292bnJja2lobXhxeXRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ0NDc4NTUsImV4cCI6MjA3MDAyMzg1NX0.-pzckKdq5eJ0g0mIxWjSh7qw6uSedDhl8SIdmWn1l10
VITE_SITE_URL=https://your-production-domain.com
```

**Remember:** Replace `your-production-domain.com` with your actual domain!

---

## Next Steps

After setting up environment variables:

1. ✅ Deploy/rebuild your application
2. ✅ Test Google OAuth login
3. ✅ Verify in browser console
4. ✅ Check Supabase auth logs
5. ✅ Document your production domain for future reference

Need help? Check `DEPLOYMENT_GUIDE.md` for detailed deployment instructions.
