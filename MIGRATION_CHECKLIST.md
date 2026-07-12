# User Migration Checklist

Use this checklist to track your progress through the migration process.

## Pre-Migration Setup

### Environment Configuration
- [ ] Add `VITE_SUPABASE_SERVICE_ROLE_KEY` to `.env` file
- [ ] Verify `.env` is in `.gitignore`
- [ ] Confirm all environment variables are set:
  - [ ] `VITE_SUPABASE_URL`
  - [ ] `VITE_SUPABASE_ANON_KEY`
  - [ ] `VITE_SUPABASE_SERVICE_ROLE_KEY`

### Documentation Review
- [ ] Read `AUTHENTICATION_MIGRATION_SUMMARY.md`
- [ ] Review `USER_MIGRATION_GUIDE.md`
- [ ] Read `MIGRATION_SETUP.md`
- [ ] Check `QUICK_MIGRATION_REFERENCE.md`

### System Health Check
- [ ] Run `npm run test:auth`
- [ ] Verify Supabase connection works
- [ ] Confirm 4 users need migration
- [ ] Check database functions are in place

## Migration Process

### Pre-Flight Checks
- [ ] Backup database (optional but recommended)
- [ ] Notify team about upcoming migration
- [ ] Schedule maintenance window if needed
- [ ] Have rollback plan ready

### Dry Run
- [ ] Run `npm run migrate:users:dry-run`
- [ ] Review output for any warnings
- [ ] Verify user list is correct:
  - [ ] victor.grigorow@gmail.com
  - [ ] yellowdyemx@gmail.com
  - [ ] jouvegas@gmail.com
  - [ ] eduardo.castillomonares@gmail.com
- [ ] Confirm no errors in dry run

### Execute Migration
- [ ] Run `npm run migrate:users`
- [ ] Monitor progress in terminal
- [ ] Wait for completion
- [ ] Note any errors or warnings
- [ ] Locate migration report JSON file

### Verify Migration
- [ ] Review migration report
- [ ] Confirm statistics:
  - [ ] Total: 4
  - [ ] Successful: 4
  - [ ] Failed: 0
- [ ] Run `npm run test:auth` again
- [ ] Verify all users now have `auth_user_id`

## Post-Migration Testing

### Email/Password Authentication
Test with each user:
- [ ] victor.grigorow@gmail.com / 123456
  - [ ] Can login
  - [ ] Has correct role (ADMIN)
  - [ ] Has correct permissions
  - [ ] Can access appropriate pages
- [ ] yellowdyemx@gmail.com / 123456
  - [ ] Can login
  - [ ] Has correct role (ADMIN)
  - [ ] Has correct permissions
  - [ ] Can access appropriate pages
- [ ] jouvegas@gmail.com / 123456
  - [ ] Can login
  - [ ] Has correct role (ADMIN)
  - [ ] Has correct permissions
  - [ ] Can access appropriate pages
- [ ] eduardo.castillomonares@gmail.com / 123456
  - [ ] Can login
  - [ ] Has correct role (ADMIN)
  - [ ] Has correct permissions
  - [ ] Can access appropriate pages

### Google OAuth Testing
- [ ] Test Google login with existing user email
- [ ] Verify automatic account linking works
- [ ] Confirm user can login with both methods
- [ ] Check dual authentication works properly

### Functional Testing
- [ ] Test logout functionality
- [ ] Test password reset flow (if implemented)
- [ ] Test invitation system for new users
- [ ] Verify RLS policies work correctly
- [ ] Test permissions enforcement
- [ ] Check session management

### Database Verification
Run these queries and verify results:

```sql
-- All users should have auth_user_id
SELECT email, auth_user_id, migrated_to_supabase_at
FROM app_users;
```
- [ ] All 4 users have `auth_user_id` (not NULL)
- [ ] All 4 users have `migrated_to_supabase_at` timestamp

```sql
-- Check temp_password_set flag
SELECT email, temp_password_set
FROM app_users
WHERE migrated_to_supabase_at IS NOT NULL;
```
- [ ] All migrated users have `temp_password_set = true`

## User Communication

### Prepare Communication
- [ ] Draft email to users
- [ ] Include migration notice
- [ ] Provide temporary password: `123456`
- [ ] Request password change
- [ ] Include login instructions
- [ ] Provide support contact

### Send Notifications
- [ ] Send email to victor.grigorow@gmail.com
- [ ] Send email to yellowdyemx@gmail.com
- [ ] Send email to jouvegas@gmail.com
- [ ] Send email to eduardo.castillomonares@gmail.com

### Track Responses
- [ ] Monitor for user questions
- [ ] Track login attempts
- [ ] Note any issues reported
- [ ] Follow up with non-responsive users

## Security Verification

### Access Control
- [ ] Verify users can only access their authorized data
- [ ] Test RLS policies prevent unauthorized access
- [ ] Confirm role-based permissions work
- [ ] Check that admin features are restricted

### Password Security
- [ ] Confirm temporary password works
- [ ] Test password change functionality
- [ ] Verify password complexity requirements
- [ ] Check password reset flow

### OAuth Security
- [ ] Verify Google OAuth only links by email
- [ ] Test that already-linked accounts can't be re-linked
- [ ] Confirm OAuth tokens are secure
- [ ] Check session management

## Cleanup & Monitoring

### Immediate Cleanup
- [ ] Review and save migration report
- [ ] Archive migration logs
- [ ] Document any issues encountered
- [ ] Update team documentation

### Optional Cleanup
- [ ] Remove `VITE_SUPABASE_SERVICE_ROLE_KEY` from `.env` (if not needed)
- [ ] Archive migration scripts (optional)
- [ ] Delete dry-run reports

### Monitoring Setup
- [ ] Set up login attempt monitoring
- [ ] Track password change rate
- [ ] Monitor for failed authentications
- [ ] Watch for OAuth linking issues

### Week 1 Monitoring
Day 1:
- [ ] Check error logs
- [ ] Review login success rate
- [ ] Note any user issues

Day 3:
- [ ] Count users who changed password
- [ ] Review support tickets
- [ ] Check system health

Day 7:
- [ ] Final health check
- [ ] Review overall success
- [ ] Document lessons learned

## Production Checklist (If Applicable)

If deploying to production:

### Pre-Production
- [ ] Complete all testing in staging
- [ ] Test rollback procedure
- [ ] Schedule production migration
- [ ] Notify all stakeholders
- [ ] Prepare support team

### Production Migration
- [ ] Enable maintenance mode (if needed)
- [ ] Run production migration
- [ ] Verify immediately
- [ ] Test critical paths
- [ ] Monitor for issues

### Post-Production
- [ ] Send user communications
- [ ] Monitor closely for 24 hours
- [ ] Be ready for rollback
- [ ] Track and resolve issues
- [ ] Update documentation

## Completion Criteria

Migration is complete when:

- [ ] ✅ All 4 users migrated successfully
- [ ] ✅ Email/password authentication works
- [ ] ✅ Google OAuth authentication works
- [ ] ✅ OAuth linking works automatically
- [ ] ✅ All tests pass
- [ ] ✅ No errors in migration report
- [ ] ✅ Users notified
- [ ] ✅ Documentation updated
- [ ] ✅ Monitoring in place
- [ ] ✅ Team trained on new system

## Rollback Checklist (If Needed)

If migration fails:

- [ ] Stop accepting new logins
- [ ] Document the failure
- [ ] Run rollback SQL:
  ```sql
  UPDATE app_users
  SET auth_user_id = NULL,
      migrated_to_supabase_at = NULL,
      temp_password_set = false
  WHERE migrated_to_supabase_at IS NOT NULL;
  ```
- [ ] Delete auth users from Supabase Dashboard
- [ ] Review error logs
- [ ] Identify root cause
- [ ] Fix issues
- [ ] Retry migration

## Notes & Issues

### Issues Encountered
```
Date | Issue | Resolution | Notes
-----|-------|-----------|-------
     |       |           |
     |       |           |
     |       |           |
```

### Important Observations
```
Date | Observation | Action Taken
-----|-------------|-------------
     |             |
     |             |
     |             |
```

### Questions & Answers
```
Question | Answer | Date
---------|--------|-----
         |        |
         |        |
         |        |
```

---

**Status:** [ ] Not Started | [ ] In Progress | [ ] Completed

**Migrated By:** ___________________

**Date Started:** ___________________

**Date Completed:** ___________________

**Migration Report:** ___________________

**Sign-off:** ___________________
