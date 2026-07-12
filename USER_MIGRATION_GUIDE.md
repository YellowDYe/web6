# User Migration to Supabase Authentication Guide

This guide explains how to migrate existing users from the `app_users` table to Supabase Authentication.

## Overview

The migration process creates Supabase Auth accounts for all existing users in the `app_users` table who don't have an `auth_user_id` yet. All migrated users will have the default password: **`123456`**

## Current Status

**Users to migrate:** 4 users
- victor.grigorow@gmail.com
- yellowdyemx@gmail.com
- jouvegas@gmail.com
- eduardo.castillomonares@gmail.com

## Prerequisites

1. Ensure you have the following environment variables in your `.env` file:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_SERVICE_ROLE_KEY` (required for admin operations)

2. Node.js installed (v16 or higher recommended)

## Migration Steps

### Step 1: Dry Run (Recommended)

First, run a dry run to preview what will happen without making any changes:

```bash
node migrate-users-to-supabase-auth.js --dry-run
```

This will show you:
- Which users will be migrated
- How many users will be affected
- Any potential issues

### Step 2: Run the Migration

Once you've reviewed the dry run results, execute the actual migration:

```bash
node migrate-users-to-supabase-auth.js
```

The script will:
1. Create Supabase Auth accounts for each unmigrated user
2. Set the password to `123456` for all users
3. Link the auth account to the existing `app_users` record
4. Mark users as migrated with `migrated_to_supabase_at` timestamp
5. Set `temp_password_set` to `true` to indicate password should be changed
6. Generate a detailed migration report

### Step 3: Verify Migration

After migration, verify that users can login:

1. Go to the login page
2. Try logging in with any migrated user's email and password `123456`
3. Check that the user has the correct role and permissions

You can also verify in the database:

```sql
SELECT
  email,
  full_name,
  auth_user_id,
  migrated_to_supabase_at,
  temp_password_set
FROM app_users
WHERE migrated_to_supabase_at IS NOT NULL;
```

## Google OAuth Linking

The system automatically handles Google OAuth authentication for existing users:

### How it Works

1. When a user signs in with Google for the first time
2. The system checks if an `app_users` record exists with the same email but no `auth_user_id`
3. If found, it automatically links the Google auth to that existing user record
4. The user can then login using either:
   - Google OAuth
   - Email/password (`123456` by default)

### Manual Testing

To test Google OAuth linking:

1. Ensure a user exists in `app_users` without `auth_user_id`
2. Click "Continue with Google" on the login page
3. Sign in with the same email address
4. The system will automatically link the accounts
5. User can now login with both methods

## Migration Report

After running the migration, a JSON report is generated: `migration-report-[timestamp].json`

The report includes:
- Timestamp of migration
- Total users processed
- Successful migrations
- Failed migrations (with error details)
- Whether it was a dry run

Example report:
```json
{
  "timestamp": "2025-10-24T20:00:00.000Z",
  "dryRun": false,
  "statistics": {
    "total": 4,
    "successful": 4,
    "failed": 0,
    "skipped": 0,
    "errors": []
  },
  "errors": []
}
```

## Troubleshooting

### Error: "User already registered"

This means the email is already in Supabase Auth. You can:
1. Delete the auth user from Supabase dashboard
2. Re-run the migration
3. Or manually link using the admin panel

### Error: "Missing environment variables"

Ensure your `.env` file contains:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_SERVICE_ROLE_KEY`

### Error: "Invalid email"

Check that all users in `app_users` have valid email addresses.

## Security Considerations

1. **Default Password**: All migrated users have the password `123456`
   - This is intentional for initial migration
   - Users should be prompted to change their password on first login
   - Consider sending password reset emails to all users

2. **Service Role Key**: The migration script requires the service role key
   - This key has admin privileges
   - Never commit it to version control
   - Keep it secure and rotate periodically

3. **Migration Logs**: The migration report may contain email addresses
   - Store it securely
   - Delete after verification
   - Don't share publicly

## Post-Migration Tasks

After successful migration:

1. **Notify Users**: Send an email to all migrated users informing them:
   - Their account has been migrated
   - Their temporary password is `123456`
   - They should change it immediately after login

2. **Force Password Change**: Consider implementing a forced password change on first login for users with `temp_password_set = true`

3. **Clean Up**: Archive or remove the migration script once all users are migrated

4. **Monitor**: Watch for login issues in the first few days after migration

## Database Schema Changes

The migration relies on these columns in `app_users`:

- `auth_user_id`: UUID linking to Supabase auth.users
- `migrated_to_supabase_at`: Timestamp of migration
- `temp_password_set`: Boolean indicating if user should change password
- `firebase_uid_archived`: Archived Firebase UID (if applicable)

## Support

If you encounter any issues during migration:

1. Check the migration report for specific errors
2. Review the database logs in Supabase dashboard
3. Verify environment variables are correct
4. Ensure the service role key has necessary permissions

## Testing Checklist

Before deploying to production:

- [ ] Run dry run successfully
- [ ] Verify all users are listed correctly
- [ ] Run actual migration
- [ ] Test login with migrated user credentials
- [ ] Test Google OAuth linking
- [ ] Verify user roles and permissions
- [ ] Check migration report for errors
- [ ] Test password reset flow
- [ ] Verify RLS policies work correctly
- [ ] Test on staging environment first

## Rollback Procedure

If you need to rollback the migration:

1. Remove `auth_user_id` from affected users:
```sql
UPDATE app_users
SET
  auth_user_id = NULL,
  migrated_to_supabase_at = NULL,
  temp_password_set = false
WHERE migrated_to_supabase_at IS NOT NULL;
```

2. Delete auth users from Supabase dashboard or via API

3. Re-run the migration when ready
