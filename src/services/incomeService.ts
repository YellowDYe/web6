import { supabase } from '../config/supabase';
import { Income, CreateIncomeData, UpdateIncomeData, IncomeWithDetails } from '../types/income';
import { getCurrentMexicoTimestamp } from '../utils/timezone';

export class IncomeService {
  private async generateNextIncomeId(): Promise<string> {
    const { data, error } = await supabase
      .from('incomes')
      .select('income_id');

    if (error) {
      console.error('Error fetching last income ID:', error);
      return `IN${Math.floor(Math.random() * 100000000)}`;
    }

    if (!data || data.length === 0) {
      return 'IN1';
    }

    const numericParts = data
      .map(item => parseInt(item.income_id.replace('IN', '')))
      .filter(num => !isNaN(num));

    const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
    return `IN${maxNumber + 1}`;
  }

  async createIncome(incomeData: CreateIncomeData): Promise<Income> {
    const income_id = await this.generateNextIncomeId();

    const { data, error } = await supabase
      .from('incomes')
      .insert([
        {
          income_id,
          ...incomeData,
          income_date: incomeData.income_date || getCurrentMexicoTimestamp()
        }
      ])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating income: ${error.message}`);
    }

    return data;
  }

  async getIncomes(): Promise<IncomeWithDetails[]> {
    const { data, error } = await supabase
      .from('incomes')
      .select(`
        *,
        bank_accounts!incomes_bank_account_id_fkey(account_name)
      `)
      .order('income_date', { ascending: false });

    if (error) {
      throw new Error(`Error fetching incomes: ${error.message}`);
    }

    // Filter out transfers between accounts
    return (data || [])
      .filter(income => !income.income_description?.includes('Transferencia entre cuentas'))
      .map(income => ({
        ...income,
        bank_account_name: income.bank_accounts?.account_name
      }));
  }

  async getIncomeById(id: string): Promise<Income | null> {
    const { data, error } = await supabase
      .from('incomes')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Error fetching income: ${error.message}`);
    }

    return data;
  }

  async updateIncome(id: string, updateData: UpdateIncomeData): Promise<Income> {
    const { data, error } = await supabase
      .from('incomes')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating income: ${error.message}`);
    }

    return data;
  }

  async deleteIncome(id: string): Promise<void> {
    const { error } = await supabase
      .from('incomes')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Error deleting income: ${error.message}`);
    }
  }

  async searchIncomes(query: string): Promise<IncomeWithDetails[]> {
    const { data, error } = await supabase
      .from('incomes')
      .select(`
        *,
        bank_accounts!incomes_bank_account_id_fkey(account_name)
      `)
      .or(`income_description.ilike.%${query}%,income_id.ilike.%${query}%`)
      .order('income_date', { ascending: false });

    if (error) {
      throw new Error(`Error searching incomes: ${error.message}`);
    }

    // Filter out transfers between accounts
    return (data || [])
      .filter(income => !income.income_description?.includes('Transferencia entre cuentas'))
      .map(income => ({
        ...income,
        bank_account_name: income.bank_accounts?.account_name
      }));
  }

  async getIncomesByBankAccount(bankAccountId: string): Promise<Income[]> {
    const { data, error } = await supabase
      .from('incomes')
      .select('*')
      .eq('bank_account_id', bankAccountId)
      .order('income_date', { ascending: false });

    if (error) {
      throw new Error(`Error fetching incomes by bank account: ${error.message}`);
    }

    return data || [];
  }

  async getIncomesByDateRange(startDate: string, endDate: string): Promise<IncomeWithDetails[]> {
    const { data, error } = await supabase
      .from('incomes')
      .select(`
        *,
        bank_accounts!incomes_bank_account_id_fkey(account_name)
      `)
      .gte('income_date', startDate)
      .lte('income_date', endDate)
      .order('income_date', { ascending: false });

    if (error) {
      throw new Error(`Error fetching incomes by date range: ${error.message}`);
    }

    // Filter out transfers between accounts
    return (data || [])
      .filter(income => !income.income_description?.includes('Transferencia entre cuentas'))
      .map(income => ({
        ...income,
        bank_account_name: income.bank_accounts?.account_name
      }));
  }
}

export const incomeService = new IncomeService();
