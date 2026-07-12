import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { Customer } from '../lib/types';
import { customerAuthService } from '../lib/customerAuthService';

interface CustomerAuthContextType {
  currentUser: User | null;
  customer: Customer | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshCustomer: () => Promise<void>;
  updateCustomer: (updates: Partial<Customer>) => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export const useCustomerAuth = () => {
  const context = useContext(CustomerAuthContext);
  if (context === undefined) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
};

interface CustomerAuthProviderProps {
  children: ReactNode;
}

export const CustomerAuthProvider: React.FC<CustomerAuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCustomer = async (user: User) => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching customer:', error);
        return null;
      }

      if (data) {
        await supabase
          .from('customers')
          .update({ last_login: new Date().toISOString() })
          .eq('id', data.id);
      }

      return data;
    } catch (error) {
      console.error('Error in fetchCustomer:', error);
      return null;
    }
  };

  const refreshCustomer = async () => {
    if (currentUser) {
      const customerData = await fetchCustomer(currentUser);
      setCustomer(customerData);
    }
  };

  const updateCustomer = async (updates: Partial<Customer>) => {
    if (!customer) return;

    try {
      const { customer: updatedCustomer, error } = await customerAuthService.updateCustomerProfile(
        customer.id,
        updates
      );

      if (error) {
        console.error('Error updating customer:', error);
        return;
      }

      if (updatedCustomer) {
        setCustomer(updatedCustomer);
      }
    } catch (error) {
      console.error('Error in updateCustomer:', error);
    }
  };

  const signOut = async () => {
    try {
      await customerAuthService.signOut();
      setCurrentUser(null);
      setCustomer(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user ?? null);
      if (session?.user) {
        fetchCustomer(session.user).then(customerData => {
          setCustomer(customerData);
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setCurrentUser(session?.user ?? null);

      if (session?.user) {
        const customerData = await fetchCustomer(session.user);
        setCustomer(customerData);
      } else {
        setCustomer(null);
      }

      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const value: CustomerAuthContextType = {
    currentUser,
    customer,
    loading,
    signOut,
    refreshCustomer,
    updateCustomer
  };

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
};
