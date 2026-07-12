# Authentication Migration Workflow

## Visual Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    CURRENT STATE                                │
├─────────────────────────────────────────────────────────────────┤
│  app_users Table:                                               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ • victor.grigorow@gmail.com      (auth_user_id: NULL)   │  │
│  │ • yellowdyemx@gmail.com          (auth_user_id: NULL)   │  │
│  │ • jouvegas@gmail.com             (auth_user_id: NULL)   │  │
│  │ • eduardo.castillomonares@...   (auth_user_id: NULL)   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Supabase Auth: Empty (no users yet)                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────────────┐
                    │  MIGRATION      │
                    │  SCRIPT RUNS    │
                    └─────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    AFTER MIGRATION                              │
├─────────────────────────────────────────────────────────────────┤
│  app_users Table:                                               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ • victor.grigorow@gmail.com      (auth_user_id: UUID1)  │  │
│  │ • yellowdyemx@gmail.com          (auth_user_id: UUID2)  │  │
│  │ • jouvegas@gmail.com             (auth_user_id: UUID3)  │  │
│  │ • eduardo.castillomonares@...   (auth_user_id: UUID4)  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Supabase Auth:                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ UUID1 → victor.grigorow@gmail.com    (pw: 123456)       │  │
│  │ UUID2 → yellowdyemx@gmail.com        (pw: 123456)       │  │
│  │ UUID3 → jouvegas@gmail.com           (pw: 123456)       │  │
│  │ UUID4 → eduardo.castillomonares@... (pw: 123456)       │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Authentication Flows

### Flow 1: Email/Password Login (After Migration)

```
User enters credentials
        ↓
┌───────────────────────┐
│ Login Form            │
│ Email: user@email.com │
│ Password: 123456      │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Supabase Auth         │
│ Validates credentials │
└───────────────────────┘
        ↓ (session created)
┌───────────────────────┐
│ useAuth.tsx           │
│ handleAuthChange()    │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Query app_users by    │
│ auth_user_id          │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Load user role and    │
│ permissions           │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ User authenticated    │
│ Redirect to dashboard │
└───────────────────────┘
```

### Flow 2: Google OAuth Login (Existing User)

```
User clicks "Continue with Google"
        ↓
┌───────────────────────┐
│ Google OAuth Popup    │
│ User signs in         │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Supabase Auth         │
│ Creates session       │
└───────────────────────┘
        ↓ (session with email)
┌───────────────────────┐
│ useAuth.tsx           │
│ handleAuthChange()    │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Check: user has       │
│ auth_user_id?         │
└───────────────────────┘
        ↓ NO
┌───────────────────────┐
│ Query app_users by    │
│ email WHERE           │
│ auth_user_id IS NULL  │
└───────────────────────┘
        ↓ FOUND
┌───────────────────────┐
│ UPDATE app_users      │
│ SET auth_user_id      │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Load user role and    │
│ permissions           │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ User authenticated    │
│ Can now use both      │
│ Google & email/pw     │
└───────────────────────┘
```

### Flow 3: New User (Invitation)

```
Admin sends invitation
        ↓
┌───────────────────────┐
│ Invitation created in │
│ user_invitations      │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ User receives email   │
│ with invitation link  │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ User clicks link      │
│ Creates account       │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Supabase Auth creates │
│ user account          │
└───────────────────────┘
        ↓ (trigger fires)
┌───────────────────────┐
│ handle_new_auth_user()│
│ database trigger      │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ Creates app_users     │
│ record with role      │
└───────────────────────┘
        ↓
┌───────────────────────┐
│ User authenticated    │
│ Redirect to dashboard │
└───────────────────────┘
```

## Migration Script Flow

```
START
  ↓
┌──────────────────────┐
│ Load .env variables  │
│ - SUPABASE_URL       │
│ - SERVICE_ROLE_KEY   │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Connect to Supabase  │
│ with Admin Client    │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Query app_users      │
│ WHERE auth_user_id   │
│ IS NULL              │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Found 4 users:       │
│ 1. victor.grigorow   │
│ 2. yellowdyemx       │
│ 3. jouvegas          │
│ 4. eduardo.castillo  │
└──────────────────────┘
  ↓
  FOR EACH USER:
  ↓
┌──────────────────────┐
│ Create Supabase Auth │
│ user with:           │
│ - Email              │
│ - Password: 123456   │
│ - Email confirmed    │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Get new auth.user.id │
│ (UUID)               │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ UPDATE app_users     │
│ SET:                 │
│ - auth_user_id=UUID  │
│ - migrated_at=now()  │
│ - temp_password=true │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Log success/failure  │
└──────────────────────┘
  ↓
  END OF LOOP
  ↓
┌──────────────────────┐
│ Generate Report:     │
│ - Total: 4           │
│ - Successful: 4      │
│ - Failed: 0          │
│ - Save to JSON       │
└──────────────────────┘
  ↓
┌──────────────────────┐
│ Display Summary      │
│ Print statistics     │
└──────────────────────┘
  ↓
END
```

## Decision Tree

```
User attempts login
  ↓
  ┌─────────────────────┐
  │ Login method?       │
  └─────────────────────┘
         ↓      ↓
    Email/PW   Google
         ↓      ↓
    ┌────────┐ ┌──────────────────┐
    │Supabase│ │Google OAuth      │
    │Auth    │ │→ Supabase Auth   │
    │Check   │ │                  │
    └────────┘ └──────────────────┘
         ↓             ↓
    ┌────────────────────────────┐
    │ Supabase Session Created   │
    └────────────────────────────┘
         ↓
    ┌────────────────────────────┐
    │ useAuth.handleAuthChange() │
    └────────────────────────────┘
         ↓
    ┌────────────────────────────┐
    │ Has auth_user_id in        │
    │ app_users?                 │
    └────────────────────────────┘
         ↓           ↓
        YES          NO
         ↓           ↓
    ┌─────────┐  ┌──────────────────┐
    │Load user│  │Find by email     │
    │& perms  │  │auth_user_id=NULL?│
    └─────────┘  └──────────────────┘
         ↓           ↓           ↓
         ↓          YES          NO
         ↓           ↓           ↓
         ↓      ┌─────────┐  ┌──────────┐
         ↓      │Link acc │  │New user  │
         ↓      │SET id   │  │(trigger) │
         ↓      └─────────┘  └──────────┘
         ↓           ↓           ↓
    ┌────────────────────────────┐
    │    User Authenticated      │
    └────────────────────────────┘
```

## Timeline

```
Day 1: Setup & Testing
├─ Add service role key to .env
├─ Run npm run test:auth
├─ Review system status
└─ Run dry-run migration

Day 1-2: Migration
├─ Run actual migration
├─ Verify migration report
├─ Test all login methods
└─ Check user roles/permissions

Day 2-3: User Communication
├─ Send emails to users
├─ Provide temp password (123456)
├─ Request password change
└─ Monitor login attempts

Week 1: Monitoring
├─ Track password changes
├─ Watch for login issues
├─ Verify OAuth linking
└─ Review access logs

Ongoing: Maintenance
├─ Monitor security
├─ Rotate service keys
├─ Update documentation
└─ Archive migration files
```

## Testing Sequence

```
┌──────────────────────────────────────┐
│ 1. Pre-Migration Tests              │
├──────────────────────────────────────┤
│ ✓ npm run test:auth                 │
│ ✓ Verify Supabase connection        │
│ ✓ Check unmigrated user count (4)   │
│ ✓ Review roles and permissions      │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│ 2. Dry Run Tests                    │
├──────────────────────────────────────┤
│ ✓ npm run migrate:users:dry-run     │
│ ✓ Review output                     │
│ ✓ Verify user list                  │
│ ✓ Check for errors                  │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│ 3. Migration Execution              │
├──────────────────────────────────────┤
│ ✓ npm run migrate:users              │
│ ✓ Monitor progress                  │
│ ✓ Review migration report           │
│ ✓ Check for errors                  │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│ 4. Post-Migration Tests             │
├──────────────────────────────────────┤
│ ✓ npm run test:auth (verify all    │
│   users migrated)                    │
│ ✓ Test email/password login         │
│   (password: 123456)                 │
│ ✓ Test Google OAuth login           │
│ ✓ Test OAuth linking                │
│ ✓ Verify roles and permissions      │
│ ✓ Test RLS policies                 │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│ 5. System Integration Tests         │
├──────────────────────────────────────┤
│ ✓ Test invitation system            │
│ ✓ Test password reset               │
│ ✓ Test permissions enforcement      │
│ ✓ Test logout functionality         │
│ ✓ Test session management           │
└──────────────────────────────────────┘
```

## Quick Command Reference

```bash
# Setup
echo "VITE_SUPABASE_SERVICE_ROLE_KEY=your_key" >> .env

# Test system health
npm run test:auth

# Preview migration (safe, no changes)
npm run migrate:users:dry-run

# Run actual migration
npm run migrate:users

# Build project
npm run build

# Start dev server (after migration)
npm run dev
```

## Success Indicators

```
✅ Migration Successful When:
├─ Migration report shows: successful=4, failed=0
├─ All users have auth_user_id in app_users
├─ Can login with email/password (123456)
├─ Can login with Google OAuth
├─ Google links to existing accounts automatically
├─ Users have correct roles and permissions
├─ RLS policies enforce proper access
└─ npm run test:auth shows all green
```

## Rollback Plan

```
If migration fails:
  ↓
┌──────────────────────────┐
│ 1. Stop using system     │
└──────────────────────────┘
  ↓
┌──────────────────────────┐
│ 2. Clear auth_user_id    │
│ UPDATE app_users         │
│ SET auth_user_id = NULL  │
└──────────────────────────┘
  ↓
┌──────────────────────────┐
│ 3. Delete auth users     │
│ from Supabase Dashboard  │
└──────────────────────────┘
  ↓
┌──────────────────────────┐
│ 4. Review error logs     │
└──────────────────────────┘
  ↓
┌──────────────────────────┐
│ 5. Fix issues            │
└──────────────────────────┘
  ↓
┌──────────────────────────┐
│ 6. Retry migration       │
└──────────────────────────┘
```

---

**For detailed information, see:**
- AUTHENTICATION_MIGRATION_SUMMARY.md - Complete implementation details
- USER_MIGRATION_GUIDE.md - Step-by-step guide
- QUICK_MIGRATION_REFERENCE.md - Quick commands
