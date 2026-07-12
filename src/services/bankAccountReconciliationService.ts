import { supabase } from '../config/supabase';
import {
  BankAccountReconciliation,
  CreateReconciliationData,
  ReconciliationHistory,
  ReconciliationSummary
} from '../types/bankAccountReconciliation';

export class BankAccountReconciliationService {
  async createReconciliation(
    reconciliationData: CreateReconciliationData,
    authUserId?: string
  ): Promise<BankAccountReconciliation> {
    const { data, error } = await supabase
      .from('bank_account_reconciliations')
      .insert([
        {
          bank_account_id: reconciliationData.bank_account_id,
          previous_balance: reconciliationData.previous_balance,
          new_balance: reconciliationData.new_balance,
          notes: reconciliationData.notes || null,
          created_by: authUserId || null,
          reconciliation_date: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating reconciliation: ${error.message}`);
    }

    return data;
  }

  async getReconciliationHistory(
    accountId: string,
    limit?: number
  ): Promise<ReconciliationHistory> {
    let query = supabase
      .from('bank_account_reconciliations')
      .select('*', { count: 'exact' })
      .eq('bank_account_id', accountId)
      .order('reconciliation_date', { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Error fetching reconciliation history: ${error.message}`);
    }

    return {
      reconciliations: data || [],
      total_count: count || 0
    };
  }

  async getLatestReconciliation(accountId: string): Promise<BankAccountReconciliation | null> {
    const { data, error } = await supabase
      .from('bank_account_reconciliations')
      .select('*')
      .eq('bank_account_id', accountId)
      .order('reconciliation_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Error fetching latest reconciliation: ${error.message}`);
    }

    return data;
  }

  async getReconciliationSummary(accountId: string): Promise<ReconciliationSummary> {
    const { data, error } = await supabase
      .from('bank_account_reconciliations')
      .select('*')
      .eq('bank_account_id', accountId)
      .order('reconciliation_date', { ascending: false });

    if (error) {
      throw new Error(`Error fetching reconciliation summary: ${error.message}`);
    }

    if (!data || data.length === 0) {
      return {
        last_reconciliation_date: null,
        last_reconciliation_balance: null,
        total_reconciliations: 0,
        total_adjustments: 0
      };
    }

    const totalAdjustments = data.reduce((sum, rec) => sum + rec.balance_difference, 0);

    return {
      last_reconciliation_date: data[0].reconciliation_date,
      last_reconciliation_balance: data[0].new_balance,
      total_reconciliations: data.length,
      total_adjustments: totalAdjustments
    };
  }

  async updateReconciliation(
    id: string,
    updates: { notes?: string; new_balance?: number }
  ): Promise<BankAccountReconciliation> {
    const { data, error } = await supabase
      .from('bank_account_reconciliations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating reconciliation: ${error.message}`);
    }

    return data;
  }

  async getReconciliationById(id: string): Promise<BankAccountReconciliation | null> {
    const { data, error } = await supabase
      .from('bank_account_reconciliations')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Error fetching reconciliation: ${error.message}`);
    }

    return data;
  }
}

export const bankAccountReconciliationService = new BankAccountReconciliationService();
