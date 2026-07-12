# Invitation System - Quick Start Guide

## For Admins: How to Invite a User

### Step 1: Create Invitation
1. Login to the system
2. Go to **Admin Panel** (top menu)
3. Click **"Usuarios"** tab
4. Click **"Invitar Usuario"** button (blue)

### Step 2: Fill Invitation Form
1. **Email**: Enter user's email address
2. **Role**: Select the role to assign (Admin, Agente, etc.)
3. Click **"Enviar Invitación"**

### Step 3: Share Invitation
- ✅ Email sent automatically (if Mailgun configured)
- ✅ Copy invitation link from success modal
- ✅ Share link manually if needed

**Important**:
- Invitation expires in 7 days
- User must use the EXACT email from invitation
- Cannot invite users who already have accounts

---

## For Users: How to Accept Invitation

### Step 1: Open Invitation Link
- Check your email for invitation from "Hola Dieta"
- Click the **"Aceptar Invitación"** button
- Or paste the link in your browser

### Step 2: Verify Invitation Details
You'll see:
- ✅ Your email address
- ✅ Your assigned role
- ✅ Who invited you
- ✅ Expiration date

### Step 3: Create Account

#### Option A: Password Registration
1. Click **"Crear cuenta con contraseña"**
2. Enter your **full name** (minimum 2 characters)
3. Create **password** (minimum 8 characters, must have uppercase, lowercase, and number)
4. Confirm password
5. Click **"Crear Cuenta"**

#### Option B: Google Registration
1. Click **"Continuar con Google"**
2. Sign in with your Google account
3. Make sure to use the email that received the invitation

### Step 4: Success!
- ✅ Your account is created
- ✅ You're automatically logged in
- ✅ You have the role assigned by admin
- ✅ Redirected to dashboard

**Important**:
- Use strong passwords (8+ characters with uppercase, lowercase, numbers)
- Use the EXACT email that received invitation
- Don't share your invitation link

---

## For Admins: Checking System Health

### Run Diagnostics
1. Go to **Admin Panel**
2. Click **"Diagnóstico"** tab
3. Click **"Ejecutar Diagnóstico"**

### What to Check
✅ **Trigger Status**: Should show "OK"
✅ **Pending Invitations**: How many waiting to be accepted
✅ **Expired Invitations**: Should clean up if too many
✅ **Orphaned Users**: Should be 0 (if not, contact support)

### When to Run
- Before sending bulk invitations
- If users report problems
- Weekly for monitoring
- After system updates

---

## Common Issues & Solutions

### ❌ "Invitation not found"
**Cause**: Invalid or expired link
**Solution**: Create new invitation for user

### ❌ "Email already has account"
**Cause**: User already registered
**Solution**: User should use "Forgot Password" on login page

### ❌ "Password too weak"
**Cause**: Password doesn't meet requirements
**Solution**: Use 8+ characters with uppercase, lowercase, and number

### ❌ "Emails don't match"
**Cause**: User used different email than invitation
**Solution**: User must use EXACT email from invitation

### ❌ "Invitation expired"
**Cause**: More than 7 days passed
**Solution**: Create new invitation for user

---

## Email Not Sending?

### Check Email Configuration
1. Go to **Admin Panel → Configuración**
2. Scroll to **Email Settings**
3. Verify Mailgun credentials
4. Click **"Enviar Email de Prueba"**

### Manual Workaround
1. When creating invitation, modal shows success
2. **Copy the invitation link** from modal
3. Send link manually via WhatsApp, Slack, etc.
4. User can still accept invitation normally

---

## Tips for Success

### For Admins
✅ Always verify email before sending invitation
✅ Choose appropriate role for each user
✅ Keep track of pending invitations
✅ Run diagnostics regularly
✅ Clean up expired invitations monthly

### For Users
✅ Check spam folder if email not received
✅ Use the exact email from invitation
✅ Create strong password
✅ Accept invitation before it expires (7 days)
✅ Contact admin if link doesn't work

---

## Need Help?

### For Admins
1. Run diagnostics in Admin Panel
2. Check invitation status in "Invitaciones" tab
3. Review system logs for errors
4. Use manual linking if user stuck

### For Users
1. Contact your system administrator
2. Verify you're using correct email
3. Check invitation hasn't expired
4. Try different browser if issues persist

---

## Quick Commands (For Developers)

### Check System Health
```sql
SELECT * FROM get_invitation_system_health();
```

### View Statistics
```sql
SELECT * FROM invitation_system_stats;
```

### Link Orphaned User
```sql
SELECT * FROM link_orphaned_auth_user('user@example.com');
```

### Clean Expired Invitations
```sql
SELECT * FROM cleanup_expired_invitations();
```

---

**Last Updated**: 2025-10-25
**Status**: Production Ready ✅
