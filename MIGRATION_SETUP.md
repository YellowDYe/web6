# Migration Setup Instructions

## Required Environment Variable

Before running the migration, you need to add the Supabase Service Role Key to your `.env` file.

### Step 1: Get Your Service Role Key

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `hkpjbcovnrckihmxqytr`
3. Go to **Settings** → **API**
4. Find the **service_role** key in the **Project API keys** section
5. Copy the key (it starts with `eyJhbGc...`)

### Step 2: Add to .env File

Add this line to your `.env` file:

```bash
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

Your complete `.env` should look like:

```bash
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# PayPal API Configuration
VITE_PAYPAL_CLIENT_ID=your_new_client_id_here
VITE_PAYPAL_CLIENT_SECRET=your_new_client_secret_here
VITE_PAYPAL_BASE_URL=https://api-m.paypal.com
```

### Step 3: Run Migration

After adding the service role key:

```bash
# Test with dry run first
npm run migrate:users:dry-run

# Run actual migration
npm run migrate:users
```

## Important Security Notes

### About Service Role Key

The service role key has **admin privileges** and can:
- Bypass Row Level Security (RLS)
- Create/delete users
- Access all data
- Perform admin operations

### Security Best Practices

1. **Never commit** the service role key to version control
2. **Keep it secure** - store it in a safe place
3. **Don't share** it publicly or in screenshots
4. **Rotate regularly** - regenerate it periodically
5. **Use only server-side** - never expose in client code
6. **Delete after migration** - remove from .env if no longer needed

### .gitignore Verification

Verify that `.env` is in your `.gitignore` file:

```bash
# Check if .env is ignored
git check-ignore .env

# Should output: .env
```

If not, add it immediately:

```bash
echo ".env" >> .gitignore
```

## Why Service Role Key is Required

The migration script needs admin privileges to:

1. **Create auth users** - Only admins can create users with the Admin API
2. **Set passwords** - Regular API cannot set passwords for other users
3. **Bypass RLS** - Need to update app_users table without restrictions
4. **Email confirmation** - Can mark emails as confirmed without verification

## Troubleshooting

### Error: "Missing environment variables"

**Solution:** Add `VITE_SUPABASE_SERVICE_ROLE_KEY` to `.env` file

### Error: "Invalid JWT"

**Solution:** Double-check you copied the complete service role key

### Error: "Insufficient privileges"

**Solution:** Make sure you're using the service_role key, not the anon key

## Alternative: Manual Migration via Supabase Dashboard

If you prefer not to use the service role key, you can manually migrate users:

1. Go to Supabase Dashboard → Authentication → Users
2. Click "Invite User" for each user
3. They'll receive an email to set their password
4. Manually link auth_user_id in app_users table

However, this approach:
- Takes more time
- Doesn't set default password
- Requires user action
- Not recommended for bulk migrations

## Next Steps

After setting up:

1. ✅ Add service role key to `.env`
2. ✅ Verify `.env` is in `.gitignore`
3. ✅ Run dry run: `npm run migrate:users:dry-run`
4. ✅ Review dry run output
5. ✅ Run migration: `npm run migrate:users`
6. ✅ Test login with migrated users
7. ✅ Check migration report
8. ✅ Consider removing service role key from `.env` after migration

## Questions?

See **USER_MIGRATION_GUIDE.md** for comprehensive documentation.
