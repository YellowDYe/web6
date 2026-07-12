# Enable Email Verification in Supabase

This guide explains how to enable email verification for customer signups in your Supabase project.

## Overview

The application is already configured to handle email verification for customer accounts. When enabled in Supabase, new customers will:

1. Register and receive a verification email
2. Be signed out immediately after registration
3. See a verification notice page with instructions
4. Click the verification link in their email
5. Complete registration automatically
6. Be redirected to login page

## Steps to Enable Email Verification

### 1. Access Supabase Dashboard

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to **Authentication** → **Providers** → **Email**

### 2. Enable Email Confirmation

In the Email provider settings:

1. Find the section **"Confirm email"**
2. Toggle **"Enable email confirmations"** to **ON**
3. Click **Save** at the bottom of the page

### 3. Configure Email Templates (Optional)

You can customize the verification email that customers receive:

1. In the Supabase dashboard, go to **Authentication** → **Email Templates**
2. Find the **"Confirm signup"** template
3. Customize the template to match your branding
4. Available variables:
   - `{{ .ConfirmationURL }}` - The verification link
   - `{{ .SiteURL }}` - Your site URL
   - `{{ .Token }}` - The verification token
   - `{{ .TokenHash }}` - Hashed token

Example template:

```html
<h2>Confirma tu correo electrónico</h2>

<p>Gracias por registrarte en Hola Dieta.</p>

<p>Haz clic en el siguiente enlace para verificar tu correo electrónico y activar tu cuenta:</p>

<p><a href="{{ .ConfirmationURL }}">Verificar mi correo</a></p>

<p>Este enlace expira en 48 horas.</p>

<p>Si no creaste esta cuenta, puedes ignorar este correo.</p>
```

### 4. Verify Configuration

After enabling email confirmation:

1. Try registering a new customer account at `/shop/signup`
2. You should see the verification notice page
3. Check the email inbox for the verification email
4. Click the verification link
5. You should be redirected to the login page
6. Login with the verified credentials

## Application Flow

### When Email Verification is ENABLED:

```
1. Customer fills signup form
2. Account created in Supabase Auth
3. Pending data stored in pending_customers table
4. User immediately signed out
5. Redirected to /shop/verify-email-notice
6. Verification email sent to customer
7. Customer clicks link in email
8. AuthCallback handles verification
9. complete_customer_registration() RPC called
10. Data moved from pending_customers to customers
11. Customer record created with auth_user_id
12. Redirected to /shop/login
13. Customer can now login
```

### When Email Verification is DISABLED:

```
1. Customer fills signup form
2. Account created in Supabase Auth
3. If customer exists: linked to auth
4. If new: data stored in pending_customers
5. User remains signed in
6. Redirected to /shop
7. Customer can use the app immediately
```

## Important Notes

### Email Provider Setup

Make sure you have configured your email provider in Supabase:

- **Development**: Supabase provides a built-in email service (limited)
- **Production**: Configure a custom SMTP provider or use a service like SendGrid

To configure a custom SMTP provider:

1. Go to **Project Settings** → **Auth** → **SMTP Settings**
2. Enable **"Enable Custom SMTP"**
3. Enter your SMTP credentials:
   - Sender email
   - Sender name
   - Host
   - Port number
   - Username
   - Password
4. Click **Save**

### Testing Email Verification

During development, you can:

1. Use Supabase's built-in email service (emails go to Supabase inbox)
2. Check emails in the **Authentication** → **Users** section
3. Use a service like [Mailtrap](https://mailtrap.io) for testing
4. Use a real email service in staging/production

### Resend Verification Email

If a customer doesn't receive the email:

1. They can click **"Reenviar Correo de Verificación"** on the verification notice page
2. The app calls `resendVerificationEmail()` method
3. A new verification email is sent
4. They must use the new link (old one is invalidated)

### Security Considerations

- Verification links expire after 48 hours by default
- Each new verification request invalidates previous links
- Users cannot login until their email is verified
- Unverified accounts are stored in `pending_customers` table
- Verified accounts are automatically moved to `customers` table

## Troubleshooting

### Email Not Received

1. Check spam/junk folder
2. Verify email provider is configured correctly
3. Check Supabase logs for email sending errors
4. Verify the email address is correct
5. Try the resend verification button

### Verification Link Not Working

1. Check if the link has expired (48 hours)
2. Request a new verification email
3. Check for typos in the URL
4. Verify the redirect URL in auth settings

### Customer Can't Login After Verification

1. Check if `complete_customer_registration()` RPC completed successfully
2. Verify the customer record exists in the `customers` table
3. Check that `auth_user_id` is properly linked
4. Review Supabase logs for errors

### Database Consistency

The system maintains data consistency:

- Unverified users: Data in `pending_customers` table
- Verified users: Data moved to `customers` table
- Failed verifications: Data remains in `pending_customers`
- Can be cleaned up periodically by deleting old pending records

## Related Files

- `/src/customer/services/customerAuthService.ts` - Auth service with signup and verification logic
- `/src/customer/pages/VerifyEmailNotice.tsx` - Verification notice page
- `/src/customer/pages/SignUpPage.tsx` - Signup form
- `/src/pages/AuthCallback.tsx` - Handles email verification callback
- `/supabase/migrations/*_create_pending_customers_table.sql` - Pending customers table
- `/supabase/migrations/*_add_pending_customer_functions.sql` - Registration functions

## Support

For more information:
- [Supabase Email Auth Documentation](https://supabase.com/docs/guides/auth/auth-email)
- [Supabase Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates)
