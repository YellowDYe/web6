import { supabase } from '../config/supabase';
import { Expense, CreateExpenseData, UpdateExpenseData, ExpenseWithDetails } from '../types/expense';
import { bankAccountService } from './bankAccountService';

export class ExpenseService {
  // Generate next expense ID (EX1, EX2, EX3...)
  private async generateNextExpenseId(): Promise<string> {
    const { data, error } = await supabase
      .from('expenses')
      .select('expense_id');

    if (error) {
      console.error('Error fetching last expense ID:', error);
      return `EX${Math.floor(Math.random() * 100000000)}`;
    }

    if (!data || data.length === 0) {
      return 'EX1';
    }

    // Parse all numeric parts and find the maximum
    const numericParts = data
      .map(item => parseInt(item.expense_id.replace('EX', '')))
      .filter(num => !isNaN(num));
    
    const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
    return `EX${maxNumber + 1}`;
  }

  // Create new expense
  async createExpense(expenseData: CreateExpenseData): Promise<Expense> {
    const expense_id = await this.generateNextExpenseId();

    if (!expenseData.bank_account_id) {
      expenseData.bank_account_id = 'BA1';
    }

    const { data, error } = await supabase
      .from('expenses')
      .insert([
        {
          expense_id,
          ...expenseData
        }
      ])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating expense: ${error.message}`);
    }

    // Note: Bank account balance is now calculated dynamically from movements
    // No need to manually adjust balances

    return data;
  }

  // Get all expenses with related data
  async getExpenses(): Promise<ExpenseWithDetails[]> {
    const { data, error } = await supabase
      .from('expenses')
      .select(`
        *,
        expense_concepts!expenses_expense_concept_id_fkey(expense_concept_name),
        suppliers!expenses_supplier_id_fkey(supplier_name)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Error fetching expenses: ${error.message}`);
    }

    // Transform the data to include concept and supplier names
    return (data || []).map(expense => ({
      ...expense,
      concept_name: expense.expense_concepts?.expense_concept_name,
      supplier_name: expense.suppliers?.supplier_name
    }));
  }

  // Get single expense by ID
  async getExpenseById(id: string): Promise<Expense | null> {
    const { data: expense, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') { // No rows found
        return null; // Not found
      }
      throw new Error(`Error fetching expense: ${error.message}`);
    }

    return expense;
  }

  // Update expense
  async updateExpense(id: string, updateData: UpdateExpenseData): Promise<Expense> {
    const { data, error } = await supabase
      .from('expenses')
      .update({
        ...updateData
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating expense: ${error.message}`);
    }

    // Note: Bank account balance is now calculated dynamically from movements
    // No need to manually adjust balances

    return data;
  }

  // Delete expense
  async deleteExpense(id: string): Promise<void> {
    // Note: Bank account balance is now calculated dynamically from movements
    // When expense is deleted, it will automatically be excluded from future calculations
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Error deleting expense: ${error.message}`);
    }
  }

  // Search expenses
  async searchExpenses(query: string): Promise<ExpenseWithDetails[]> {
    const { data, error } = await supabase
      .from('expenses')
      .select(`
        *,
        expense_concepts!expenses_expense_concept_id_fkey(expense_concept_name),
        suppliers!expenses_supplier_id_fkey(supplier_name)
      `)
      .or(`expense_name.ilike.%${query}%,expense_id.ilike.%${query}%`)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Error searching expenses: ${error.message}`);
    }

    return (data || []).map(expense => ({
      ...expense,
      concept_name: expense.expense_concepts?.expense_concept_name,
      supplier_name: expense.suppliers?.supplier_name
    }));
  }
}

export const expenseService = new ExpenseService();