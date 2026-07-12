export interface Income {
  id: string;
  income_id: string;
  income_description: string;
  bank_account_id: string;
  income_amount: number;
  income_date: string;
  is_reconciliation_adjustment: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateIncomeData {
  income_description: string;
  bank_account_id: string;
  income_amount: number;
  income_date?: string;
  is_reconciliation_adjustment?: boolean;
}

export interface UpdateIncomeData {
  income_description?: string;
  bank_account_id?: string;
  income_amount?: number;
  income_date?: string;
  is_reconciliation_adjustment?: boolean;
}

export interface IncomeWithDetails extends Income {
  bank_account_name?: string;
}
