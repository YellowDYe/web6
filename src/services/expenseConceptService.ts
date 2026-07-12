import { supabase } from '../config/supabase';
import { ExpenseConcept, CreateExpenseConceptData, UpdateExpenseConceptData } from '../types/expenseConcept';

export class ExpenseConceptService {
  // Generate next expense concept ID (EC1, EC2, EC3...)
  private async generateNextConceptId(): Promise<string> {
    const { data, error } = await supabase
      .from('expense_concepts')
      .select('expense_concept_id');

    if (error) {
      console.error('Error fetching last expense concept ID:', error);
      return `EC${Math.floor(Math.random() * 100000000)}`;
    }

    if (!data || data.length === 0) {
      return 'EC1';
    }

    // Parse all numeric parts and find the maximum
    const numericParts = data
      .map(item => parseInt(item.expense_concept_id.replace('EC', '')))
      .filter(num => !isNaN(num));
    
    const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
    return `EC${maxNumber + 1}`;
  }

  // Create new expense concept
  async createConcept(conceptData: CreateExpenseConceptData): Promise<ExpenseConcept> {
    const expense_concept_id = await this.generateNextConceptId();

    const { data, error } = await supabase
      .from('expense_concepts')
      .insert([
        {
          expense_concept_id,
          ...conceptData
        }
      ])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating expense concept: ${error.message}`);
    }

    return data;
  }

  // Get all expense concepts
  async getConcepts(): Promise<ExpenseConcept[]> {
    const { data, error } = await supabase
      .from('expense_concepts')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Error fetching expense concepts: ${error.message}`);
    }

    return data || [];
  }

  // Get single expense concept by ID
  async getConceptById(id: string): Promise<ExpenseConcept | null> {
    const { data, error } = await supabase
      .from('expense_concepts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Not found
      }
      throw new Error(`Error fetching expense concept: ${error.message}`);
    }

    return data;
  }

  // Update expense concept
  async updateConcept(id: string, updateData: UpdateExpenseConceptData): Promise<ExpenseConcept> {
    const { data, error } = await supabase
      .from('expense_concepts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating expense concept: ${error.message}`);
    }

    return data;
  }

  // Delete expense concept
  async deleteConcept(id: string): Promise<void> {
    const { error } = await supabase
      .from('expense_concepts')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Error deleting expense concept: ${error.message}`);
    }
  }
}

export const expenseConceptService = new ExpenseConceptService();