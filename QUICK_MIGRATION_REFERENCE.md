# Quick Migration Reference

## Summary

This implementation migrates existing users to Supabase Authentication with default password `123456` and enables automatic Google OAuth linking.

## Files Created/Modified

### New Files
1. **migrate-users-to-supabase-auth.js** - Migration script
2. **USER_MIGRATION_GUIDE.md** - Comprehensive guide
3. **QUICK_MIGRATION_REFERENCE.md** - This file

### Modified Files
1. **package.json** - Added migration scripts
2. **supabase/migrations/[timestamp]_add_set_password_for_oauth_users.sql** - Database functions

### Existing Files (Already Configured)
1. **src/hooks/useAuth.tsx** - Already handles Google OAuth linking (lines 88-126)

## Quick Commands

```bash
# Dry run (preview without changes)
npm run migrate:users:dry-run

# Run actual migration
npm run migrate:users

# Alternative direct execution
node migrate-users-to-supabase-auth.js --dry-run
node migrate-users-to-supabase-auth.js
```

## Users to Migrate

4 users found without auth_user_id:
1. victor.grigorow@gmail.com
2. yellowdyemx@gmail.com
3. jouvegas@gmail.com
4. eduardo.castillomonares@gmail.com

## Default Password

**All migrated users:** `123456`

## How It Works

### Email/Password Migration
1. Script creates Supabase Auth account for each user
2. Sets password to `123456`
3. Links auth account to app_users record
4. Marks user as migrated

### Google OAuth Linking
1. User clicks "Continue with Google"
2. System checks if email exists in app_users without auth_user_id
3. Automatically links Google auth to existing record
4. User can login with both Google and email/password

## Testing Steps

1. **Test Email/Password Login**
   ```
   Email: victor.grigorow@gmail.com
   Password: 123456
   ```

2. **Test Google OAuth**
   - Click "Continue with Google"
   - Sign in with any of the 4 user emails
   - Should auto-link to existing account

3. **Verify Database**
   ```sql
   SELECT email, auth_user_id, migrated_to_supabase_at
   FROM app_users
   WHERE migrated_to_supabase_at IS NOT NULL;
   ```

## Important Notes

- New users should use the invitation system (already implemented)
- Migrated users can login immediately after migration
- Google OAuth users are automatically linked by email
- Migration report is generated after each run
- Script is idempotent (safe to run multiple times)

## Security Checklist

- [ ] Keep VITE_SUPABASE_SERVICE_ROLE_KEY secure
- [ ] Notify users about temporary password
- [ ] Consider forcing password change on first login
- [ ] Monitor failed login attempts
- [ ] Review migration report for errors

## Need Help?

See **USER_MIGRATION_GUIDE.md** for:
- Detailed troubleshooting
- Rollback procedures
- Security considerations
- Post-migration tasks
