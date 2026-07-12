import { supabase } from '../config/supabase';

export interface MercadoPagoMovement {
  id: string;
  movement_id: string;
  mp_payment_id: string;
  date_created: string;
  description: string;
  concepto: string | null;
  payment_type: string;
  payment_method: string;
  currency: string;
  transaction_amount: number;
  fee_amount: number;
  net_amount: number;
  payer_email: string | null;
  external_reference: string | null;
  import_status: string;
  expense_id: string | null;
  rejection_reason: string | null;
  matched_rule_id: string | null;
  raw_data: any;
  created_at: string;
  updated_at: string;
}

export interface MercadoPagoRule {
  id: string;
  rule_name: string;
  description_pattern: string;
  payment_type_pattern: string | null;
  amount_filter: number | null;
  rule_action: string;
  expense_concept_id: string | null;
  supplier_id: string | null;
  bank_account_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MercadoPagoRuleForm {
  rule_name: string;
  description_pattern: string;
  payment_type_pattern: string | null;
  amount_filter: number | null;
  rule_action: string;
  expense_concept_id: string | null;
  supplier_id: string | null;
  bank_account_id: string | null;
  is_active: boolean;
}

export interface MovementStats {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export interface MovementFilters {
  status?: string;
  payment_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  pageSize?: number;
}

class MercadoPagoMovementService {
  async syncMovements(daysBack = 30): Promise<any> {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mercado-pago-sync`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'sync', days_back: daysBack }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Error en sincronizacion');
    return data;
  }

  async syncOutgoing(daysBack = 30): Promise<any> {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mercado-pago-sync`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'sync-outgoing', days_back: daysBack }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Error al sincronizar egresos');
    return data;
  }

  async syncWithdrawals(daysBack = 30): Promise<any> {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mercado-pago-sync`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'sync-withdrawals', days_back: daysBack }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Error al sincronizar retiros');
    return data;
  }

  async getMovements(filters: MovementFilters = {}): Promise<{ data: MercadoPagoMovement[]; count: number }> {
    const { status, payment_type, date_from, date_to, page = 0, pageSize = 25 } = filters;

    let query = supabase
      .from('mercado_pago_movements')
      .select('*', { count: 'exact' });

    if (status) query = query.eq('import_status', status);
    if (payment_type) query = query.eq('payment_type', payment_type);
    if (date_from) query = query.gte('date_created', date_from);
    if (date_to) query = query.lte('date_created', date_to);

    query = query
      .order('date_created', { ascending: false })
      .range(page * pageSize, (page + 1) * pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { data: data || [], count: count || 0 };
  }

  async getMovementStats(): Promise<MovementStats> {
    const { data, error } = await supabase
      .from('mercado_pago_movements')
      .select('import_status');

    if (error) throw new Error(error.message);

    const stats: MovementStats = { pending: 0, approved: 0, rejected: 0, total: 0 };
    for (const row of data || []) {
      stats.total++;
      if (row.import_status === 'pending') stats.pending++;
      else if (row.import_status === 'approved') stats.approved++;
      else if (row.import_status === 'rejected') stats.rejected++;
    }
    return stats;
  }

  async approveMovement(id: string, expenseId: string): Promise<void> {
    const { error } = await supabase
      .from('mercado_pago_movements')
      .update({
        import_status: 'approved',
        expense_id: expenseId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async rejectMovement(id: string, reason: string): Promise<void> {
    const { error } = await supabase
      .from('mercado_pago_movements')
      .update({
        import_status: 'rejected',
        rejection_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async deleteMovements(ids: string[]): Promise<void> {
    const { error } = await supabase
      .from('mercado_pago_movements')
      .delete()
      .in('id', ids);

    if (error) throw new Error(error.message);
  }

  // Rules
  async getRules(): Promise<MercadoPagoRule[]> {
    const { data, error } = await supabase
      .from('mercado_pago_rules')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async createRule(rule: MercadoPagoRuleForm): Promise<MercadoPagoRule> {
    const { data, error } = await supabase
      .from('mercado_pago_rules')
      .insert(rule)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async updateRule(id: string, rule: Partial<MercadoPagoRuleForm>): Promise<void> {
    const { error } = await supabase
      .from('mercado_pago_rules')
      .update({ ...rule, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async deleteRule(id: string): Promise<void> {
    await supabase
      .from('mercado_pago_movements')
      .update({ matched_rule_id: null, updated_at: new Date().toISOString() })
      .eq('matched_rule_id', id)
      .eq('import_status', 'pending');

    const { error } = await supabase
      .from('mercado_pago_rules')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async applyRulesToMovements(): Promise<{ matched: number; discarded: number }> {
    const rules = await this.getRules();
    const activeRules = rules.filter(r => r.is_active);
    if (activeRules.length === 0) return { matched: 0, discarded: 0 };

    const { data: pendingMovements, error } = await supabase
      .from('mercado_pago_movements')
      .select('*')
      .eq('import_status', 'pending');

    if (error) throw new Error(error.message);
    if (!pendingMovements || pendingMovements.length === 0) return { matched: 0, discarded: 0 };

    let matched = 0;
    let discarded = 0;

    for (const movement of pendingMovements) {
      for (const rule of activeRules) {
        if (!matchesRule(movement, rule)) continue;

        if (rule.rule_action === 'discard') {
          await supabase
            .from('mercado_pago_movements')
            .update({
              import_status: 'rejected',
              rejection_reason: `Descartado por regla: ${rule.rule_name}`,
              matched_rule_id: rule.id,
              updated_at: new Date().toISOString(),
            })
            .eq('id', movement.id);
          discarded++;
        } else {
          await supabase
            .from('mercado_pago_movements')
            .update({
              matched_rule_id: rule.id,
              updated_at: new Date().toISOString(),
            })
            .eq('id', movement.id);
          matched++;
        }
        break;
      }
    }

    return { matched, discarded };
  }
}

function matchesRule(movement: MercadoPagoMovement, rule: MercadoPagoRule): boolean {
  if (rule.description_pattern) {
    const pattern = rule.description_pattern.toLowerCase();
    const desc = movement.description.toLowerCase();
    if (!desc.includes(pattern)) return false;
  }

  if (rule.payment_type_pattern) {
    const typePattern = rule.payment_type_pattern.toLowerCase();
    if (movement.payment_type.toLowerCase() !== typePattern) return false;
  }

  if (rule.amount_filter !== null && rule.amount_filter !== undefined) {
    const movementAbs = Math.abs(movement.transaction_amount);
    if (Math.abs(movementAbs - rule.amount_filter) > 0.01) return false;
  }

  return true;
}

export const mercadoPagoMovementService = new MercadoPagoMovementService();
