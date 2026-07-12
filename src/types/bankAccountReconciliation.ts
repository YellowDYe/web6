export interface BankAccountReconciliation {
  id: string;
  bank_account_id: string;
  previous_balance: number;
  new_balance: number;
  balance_difference: number;
  reconciliation_date: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateReconciliationData {
  bank_account_id: string;
  previous_balance: number;
  new_balance: number;
  notes?: string;
}

export interface ReconciliationFormData {
  new_balance: number;
  notes: string;
  confirmed: boolean;
}

export interface ReconciliationHistory {
  reconciliations: BankAccountReconciliation[];
  total_count: number;
}

export interface ReconciliationSummary {
  last_reconciliation_date: string | null;
  last_reconciliation_balance: number | null;
  total_reconciliations: number;
  total_adjustments: number;
}
