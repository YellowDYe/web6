import { supabase } from './supabaseClient';
import { Customer } from './types';

export interface SignUpData {
  email: string;
  password: string;
  customer_name: string;
  customer_lastname: string;
  customer_phone: string;
  customer_street: string;
  customer_street_number: string;
  customer_interior_number?: string;
  customer_colonia: string;
  customer_delegacion: string;
  customer_postal_code: string;
  customer_delivery_instructions?: string;
  customer_restrictions?: string[];
  country_code?: string;
  billing_name?: string;
  rfc?: string;
  billing_postal_code?: string;
  billing_neighborhood?: string;
  billing_street?: string;
  billing_exterior_number?: string;
  billing_interior_number?: string;
  billing_state?: string;
  billing_municipality?: string;
  tax_regime?: string;
}

export interface EmailCheckResult {
  email_exists: boolean;
  has_auth: boolean;
  customer_data: Customer | null;
}

export class CustomerAuthService {
  async checkEmailExists(email: string): Promise<EmailCheckResult> {
    try {
      const { data, error } = await supabase
        .rpc('check_customer_email_exists', { p_email: email })
        .single();

      if (error) throw error;

      return {
        email_exists: data.email_exists,
        has_auth: data.has_auth,
        customer_data: data.customer_data
      };
    } catch (error) {
      console.error('Error checking email:', error);
      throw error;
    }
  }

  async signUp(signUpData: SignUpData): Promise<{ user: any; customer: Customer | null; error: string | null }> {
    try {
      const emailCheck = await this.checkEmailExists(signUpData.email);

      if (emailCheck.has_auth) {
        return {
          user: null,
          customer: null,
          error: 'Este correo ya tiene una cuenta. Por favor inicia sesión o recupera tu contraseña.'
        };
      }

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: signUpData.email,
        password: signUpData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/verify-email`,
          data: {
            customer_name: signUpData.customer_name,
            customer_lastname: signUpData.customer_lastname
          }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No user returned from signup');

      let customer: Customer | null = null;

      if (emailCheck.email_exists && emailCheck.customer_data) {
        const { data: linkedCustomer, error: linkError } = await supabase
          .rpc('link_customer_to_auth', {
            p_email: signUpData.email,
            p_auth_user_id: authData.user.id
          })
          .single();

        if (linkError) throw linkError;
        customer = linkedCustomer;
      } else {
        const customerId = await this.generateNextCustomerId();

        const { data: newCustomer, error: customerError } = await supabase
          .from('customers')
          .insert({
            customer_id: customerId,
            auth_user_id: authData.user.id,
            customer_email: signUpData.email,
            customer_name: signUpData.customer_name,
            customer_lastname: signUpData.customer_lastname,
            customer_phone: signUpData.customer_phone,
            customer_street: signUpData.customer_street,
            customer_street_number: signUpData.customer_street_number,
            customer_interior_number: signUpData.customer_interior_number || '',
            customer_colonia: signUpData.customer_colonia,
            customer_delegacion: signUpData.customer_delegacion,
            customer_postal_code: signUpData.customer_postal_code,
            customer_delivery_instructions: signUpData.customer_delivery_instructions || '',
            customer_restrictions: signUpData.customer_restrictions || [],
            customer_notes: '',
            country_code: signUpData.country_code || '+52',
            billing_name: signUpData.billing_name || '',
            rfc: signUpData.rfc || '',
            billing_postal_code: signUpData.billing_postal_code || '',
            billing_neighborhood: signUpData.billing_neighborhood || '',
            billing_street: signUpData.billing_street || '',
            billing_exterior_number: signUpData.billing_exterior_number || '',
            billing_interior_number: signUpData.billing_interior_number || '',
            billing_state: signUpData.billing_state || '',
            billing_municipality: signUpData.billing_municipality || '',
            tax_regime: signUpData.tax_regime || '',
            email_verified: false,
            last_login: new Date().toISOString()
          })
          .select()
          .single();

        if (customerError) throw customerError;
        customer = newCustomer;
      }

      return {
        user: authData.user,
        customer,
        error: null
      };
    } catch (error: any) {
      console.error('Sign up error:', error);
      return {
        user: null,
        customer: null,
        error: error.message || 'Error al crear la cuenta'
      };
    }
  }

  async signIn(email: string, password: string): Promise<{ user: any; customer: Customer | null; error: string | null }> {
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No user returned from sign in');

      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('auth_user_id', authData.user.id)
        .maybeSingle();

      if (customerError) throw customerError;

      if (customer) {
        await supabase
          .from('customers')
          .update({ last_login: new Date().toISOString() })
          .eq('id', customer.id);
      }

      return {
        user: authData.user,
        customer,
        error: null
      };
    } catch (error: any) {
      console.error('Sign in error:', error);
      let errorMessage = 'Error al iniciar sesión';

      if (error.message?.includes('Invalid login credentials')) {
        errorMessage = 'Correo o contraseña incorrectos';
      } else if (error.message?.includes('Email not confirmed')) {
        errorMessage = 'Por favor verifica tu correo antes de iniciar sesión';
      }

      return {
        user: null,
        customer: null,
        error: errorMessage
      };
    }
  }

  async signInWithGoogle(): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) throw error;

      return { error: null };
    } catch (error: any) {
      console.error('Google sign in error:', error);
      return {
        error: error.message || 'Error al iniciar sesión con Google'
      };
    }
  }

  async signOut(): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      return { error: null };
    } catch (error: any) {
      console.error('Sign out error:', error);
      return {
        error: error.message || 'Error al cerrar sesión'
      };
    }
  }

  async resetPassword(email: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });

      if (error) throw error;

      return { error: null };
    } catch (error: any) {
      console.error('Reset password error:', error);
      return {
        error: error.message || 'Error al enviar correo de recuperación'
      };
    }
  }

  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      return { error: null };
    } catch (error: any) {
      console.error('Update password error:', error);
      return {
        error: error.message || 'Error al actualizar contraseña'
      };
    }
  }

  async getCurrentCustomer(): Promise<Customer | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) return null;

      const { data: customer, error } = await supabase
        .from('customers')
        .select('*')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      return customer;
    } catch (error) {
      console.error('Error getting current customer:', error);
      return null;
    }
  }

  async updateCustomerProfile(customerId: string, updates: Partial<Customer>): Promise<{ customer: Customer | null; error: string | null }> {
    try {
      const { data: customer, error } = await supabase
        .from('customers')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', customerId)
        .select()
        .single();

      if (error) throw error;

      return {
        customer,
        error: null
      };
    } catch (error: any) {
      console.error('Update customer profile error:', error);
      return {
        customer: null,
        error: error.message || 'Error al actualizar perfil'
      };
    }
  }

  async resendVerificationEmail(): Promise<{ error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('No authenticated user');

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: user.email!,
        options: {
          emailRedirectTo: `${window.location.origin}/verify-email`
        }
      });

      if (error) throw error;

      return { error: null };
    } catch (error: any) {
      console.error('Resend verification error:', error);
      return {
        error: error.message || 'Error al reenviar correo de verificación'
      };
    }
  }

  private async generateNextCustomerId(): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('customer_id');

      if (error) throw error;

      if (!data || data.length === 0) {
        return 'CUST-0001';
      }

      const numericParts = data
        .map(item => parseInt(item.customer_id.replace('CUST-', '')))
        .filter(num => !isNaN(num));

      const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
      const nextNumber = maxNumber + 1;
      return `CUST-${nextNumber.toString().padStart(4, '0')}`;
    } catch (error) {
      console.error('Error generating customer ID:', error);
      return 'CUST-0001';
    }
  }
}

export const customerAuthService = new CustomerAuthService();
