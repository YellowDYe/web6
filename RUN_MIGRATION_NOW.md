# Run Migration Now - Step by Step

## Current Status

✅ **Migration script is ready**
✅ **Database functions are deployed**
✅ **4 users identified for migration:**
- victor.grigorow@gmail.com
- yellowdyemx@gmail.com
- jouvegas@gmail.com
- eduardo.castillomonares@gmail.com

⚠️ **Missing:** Service Role Key (required for migration)

## Get Service Role Key (2 minutes)

### Option 1: From Supabase Dashboard

1. Open your browser and go to: https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr

2. If not logged in, log in to your Supabase account

3. Click on **Settings** (⚙️ icon in the left sidebar)

4. Click on **API** in the settings menu

5. Scroll down to **Project API keys** section

6. Find the key labeled **service_role** (⚠️ NOT the anon key)

7. Click the copy icon to copy the entire key

8. The key should start with: `eyJhbGc...`

### Option 2: Alternative Direct Link

Go directly to: https://supabase.com/dashboard/project/hkpjbcovnrckihmxqytr/settings/api

## Add Key to .env File (1 minute)

1. Open your `.env` file in the project root

2. Add this line at the end:
   ```bash
   VITE_SUPABASE_SERVICE_ROLE_KEY=paste_your_key_here
   ```

3. Replace `paste_your_key_here` with the key you copied

4. Save the file

Your `.env` should now look like:
```bash
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_SUPABASE_URL=https://hkpjbcovnrckihmxqytr.supabase.co
VITE_SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# PayPal API Configuration
...
```

## Run Migration (3 minutes)

### Step 1: Test System Health

```bash
npm run test:auth
```

Expected output:
```
✓ Connection successful
⚠️  4 user(s) need migration:
   - victor.grigorow@gmail.com
   - yellowdyemx@gmail.com
   - jouvegas@gmail.com
   - eduardo.castillomonares@gmail.com
```

### Step 2: Dry Run (Optional but Recommended)

```bash
npm run migrate:users:dry-run
```

This previews the migration without making changes.

Expected output:
```
Found 4 user(s) to migrate:
   📧 victor.grigorow@gmail.com (USR1)
      [DRY RUN] Would create auth user and link to app_users
   📧 yellowdyemx@gmail.com (USR2)
      [DRY RUN] Would create auth user and link to app_users
   ...

Total Users:      4
✅ Successful:    4
```

### Step 3: Run Actual Migration

```bash
npm run migrate:users
```

Expected output:
```
Found 4 user(s) to migrate:

   📧 victor.grigorow@gmail.com (USR1)
      ✅ Created auth user: [uuid]
      ✅ Linked to app_users record
   📧 yellowdyemx@gmail.com (USR2)
      ✅ Created auth user: [uuid]
      ✅ Linked to app_users record
   📧 jouvegas@gmail.com (USR4)
      ✅ Created auth user: [uuid]
      ✅ Linked to app_users record
   📧 eduardo.castillomonares@gmail.com (USR5)
      ✅ Created auth user: [uuid]
      ✅ Linked to app_users record

════════════════════════════════════════
   Migration Summary
════════════════════════════════════════

Total Users:      4
✅ Successful:    4
❌ Failed:        0

✨ Migration completed successfully!

⚠️  IMPORTANT: All migrated users have the password: 123456
   Please remind users to change their password after first login.
```

### Step 4: Verify Migration

```bash
npm run test:auth
```

Expected output:
```
✓ Connection successful
✅ All users migrated

✅ 4 user(s) already migrated:
   - victor.grigorow@gmail.com (migrated: [date])
   - yellowdyemx@gmail.com (migrated: [date])
   - jouvegas@gmail.com (migrated: [date])
   - eduardo.castillomonares@gmail.com (migrated: [date])

✨ All users migrated! Authentication system ready.
```

## Test Login (2 minutes)

1. Start the development server (if not running):
   ```bash
   npm run dev
   ```

2. Open your browser to the application

3. Try logging in with:
   - **Email:** victor.grigorow@gmail.com
   - **Password:** 123456

4. You should be logged in successfully!

5. Test with other users if desired

## Test Google OAuth (2 minutes)

1. Log out from the application

2. Click "Continue with Google"

3. Sign in with any of the migrated user emails

4. Should log in successfully

5. The account is now linked - user can login with both methods!

## What Happens After Migration?

✅ **All 4 users can now login with:**
- Email and password `123456`
- Google OAuth (automatically linked)

✅ **Users maintain their:**
- ADMIN role
- All permissions
- Full access to the system

✅ **Security:**
- Passwords are securely hashed by Supabase
- Service role key can be removed from `.env` after migration
- Users should change their password on first login

## Troubleshooting

### "Missing environment variables"

**Problem:** Service role key not found in `.env`

**Solution:** Follow the "Get Service Role Key" section above

### "User already registered"

**Problem:** Email already exists in Supabase Auth

**Solution:**
1. Go to Supabase Dashboard → Authentication → Users
2. Find and delete the existing user
3. Run migration again

### "Invalid JWT" or "Unauthorized"

**Problem:** Service role key is incorrect

**Solution:**
1. Verify you copied the complete key
2. Make sure you copied the **service_role** key, not the anon key
3. Check for extra spaces or missing characters

### Migration Script Doesn't Run

**Problem:** Node.js error or script not found

**Solution:**
1. Make sure you're in the project root directory
2. Run `npm install` to ensure dependencies are installed
3. Try running directly: `node migrate-users-to-supabase-auth.js`

## After Migration Checklist

- [ ] All 4 users migrated successfully
- [ ] Tested login with email/password
- [ ] Tested Google OAuth login
- [ ] Migration report generated
- [ ] Users notified about password `123456`
- [ ] Service role key removed from `.env` (optional)

## Security Reminder

🔒 **Important:** The service role key has admin privileges:
- Can bypass Row Level Security
- Can create/delete users
- Should not be committed to git
- Consider removing from `.env` after migration

## Need More Help?

See these detailed guides:
- **USER_MIGRATION_GUIDE.md** - Comprehensive troubleshooting
- **MIGRATION_SETUP.md** - Detailed setup instructions
- **START_HERE_MIGRATION.md** - Complete overview

## Ready to Start?

**Time Required:** 10-15 minutes total

**Current Step:** Get the service role key from Supabase Dashboard

**Next Step:** Add it to `.env` and run the migration

---

**You're almost there! Just need the service role key to proceed.** 🚀
