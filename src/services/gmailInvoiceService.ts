import { supabase } from '../config/supabase';
import {
  GmailInvoiceImport,
  GmailInvoiceRule,
  CreateGmailInvoiceRule,
  UpdateGmailInvoiceRule,
} from '../types/gmailConfig';

class GmailInvoiceService {
  // --- Invoice Imports ---

  async getImports(status?: string): Promise<GmailInvoiceImport[]> {
    let query = supabase
      .from('gmail_invoice_imports')
      .select('*')
      .order('received_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Error fetching Gmail imports: ${error.message}`);
    return data || [];
  }

  async getImportById(id: string): Promise<GmailInvoiceImport | null> {
    const { data, error } = await supabase
      .from('gmail_invoice_imports')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Error fetching import: ${error.message}`);
    return data;
  }

  async approveImport(id: string, expenseId: string): Promise<void> {
    const { error } = await supabase
      .from('gmail_invoice_imports')
      .update({
        status: 'approved',
        expense_id: expenseId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(`Error approving import: ${error.message}`);
  }

  async rejectImport(id: string, reason: string): Promise<void> {
    const { error } = await supabase
      .from('gmail_invoice_imports')
      .update({
        status: 'rejected',
        rejection_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(`Error rejecting import: ${error.message}`);
  }

  async deleteImport(id: string): Promise<void> {
    const { error } = await supabase
      .from('gmail_invoice_imports')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Error deleting import: ${error.message}`);
  }

  async deleteImports(ids: string[]): Promise<void> {
    const { error } = await supabase
      .from('gmail_invoice_imports')
      .delete()
      .in('id', ids);

    if (error) throw new Error(`Error deleting imports: ${error.message}`);
  }

  async getImportStats(): Promise<{ pending: number; approved: number; rejected: number; error: number }> {
    const { data, error } = await supabase
      .from('gmail_invoice_imports')
      .select('status');

    if (error) throw new Error(`Error fetching import stats: ${error.message}`);

    const stats = { pending: 0, approved: 0, rejected: 0, error: 0 };
    (data || []).forEach(row => {
      if (row.status in stats) {
        stats[row.status as keyof typeof stats]++;
      }
    });
    return stats;
  }

  // --- Invoice Rules ---

  async getRules(): Promise<GmailInvoiceRule[]> {
    const { data, error } = await supabase
      .from('gmail_invoice_rules')
      .select('*')
      .order('rule_name', { ascending: true });

    if (error) throw new Error(`Error fetching Gmail rules: ${error.message}`);
    return data || [];
  }

  async createRule(rule: CreateGmailInvoiceRule): Promise<GmailInvoiceRule> {
    const { data, error } = await supabase
      .from('gmail_invoice_rules')
      .insert([rule])
      .select()
      .single();

    if (error) throw new Error(`Error creating rule: ${error.message}`);
    return data;
  }

  async updateRule(id: string, updates: UpdateGmailInvoiceRule): Promise<GmailInvoiceRule> {
    const { data, error } = await supabase
      .from('gmail_invoice_rules')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Error updating rule: ${error.message}`);
    return data;
  }

  async deleteRule(id: string): Promise<void> {
    const { error } = await supabase
      .from('gmail_invoice_rules')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Error deleting rule: ${error.message}`);
  }

  // --- Rule Application (Client-Side) ---

  private matchesRule(
    rule: GmailInvoiceRule,
    fromEmail: string,
    subject: string
  ): boolean {
    const escapeForRegex = (str: string) =>
      str.replace(/([.+?^${}()|[\]\\])/g, '\\$1').replace(/\*/g, '.*');

    const emailRegex = new RegExp(escapeForRegex(rule.sender_email_pattern), 'i');
    if (!emailRegex.test(fromEmail)) return false;

    if (rule.subject_pattern) {
      const subjectRegex = new RegExp(escapeForRegex(rule.subject_pattern), 'i');
      if (!subjectRegex.test(subject)) return false;
    }

    return true;
  }

  async applyRulesToImports(importIds?: string[]): Promise<{ matched: number; discarded: number }> {
    const { data: rules, error: rulesError } = await supabase
      .from('gmail_invoice_rules')
      .select('*')
      .eq('is_active', true);

    if (rulesError) throw new Error(`Error fetching rules: ${rulesError.message}`);
    if (!rules || rules.length === 0) return { matched: 0, discarded: 0 };

    let query = supabase
      .from('gmail_invoice_imports')
      .select('*')
      .eq('status', 'pending');

    if (importIds && importIds.length > 0) {
      query = query.in('id', importIds);
    }

    const { data: imports, error: importsError } = await query;
    if (importsError) throw new Error(`Error fetching imports: ${importsError.message}`);
    if (!imports || imports.length === 0) return { matched: 0, discarded: 0 };

    let matched = 0;
    let discarded = 0;

    for (const imp of imports) {
      for (const rule of rules as GmailInvoiceRule[]) {
        if (this.matchesRule(rule, imp.from_email, imp.subject)) {
          if (rule.rule_action === 'discard') {
            await supabase
              .from('gmail_invoice_imports')
              .update({
                status: 'rejected',
                rejection_reason: `Descartado por regla: ${rule.rule_name}`,
                matched_rule_id: rule.id,
                updated_at: new Date().toISOString(),
              })
              .eq('id', imp.id);
            discarded++;
          } else {
            const updatedData = { ...(imp.extracted_data || {}) };
            if (rule.expense_concept_id) updatedData.expense_concept_id = rule.expense_concept_id;
            if (rule.supplier_id) updatedData.supplier_id = rule.supplier_id;
            if (rule.bank_account_id) updatedData.bank_account_id = rule.bank_account_id;

            await supabase
              .from('gmail_invoice_imports')
              .update({
                extracted_data: updatedData,
                matched_rule_id: rule.id,
                updated_at: new Date().toISOString(),
              })
              .eq('id', imp.id);
            matched++;
          }
          break;
        }
      }
    }

    return { matched, discarded };
  }
}

export const gmailInvoiceService = new GmailInvoiceService();
