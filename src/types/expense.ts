export interface Expense {
  id: string;
  expense_id: string;
  expense_name: string;
  expense_date: string;
  expense_concept_id: string;
  supplier_id: string | null;
  expense_total: number;
  expense_iva: number;
  expense_invoice: string;
  is_reconciliation_adjustment: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateExpenseData {
  expense_name: string;
  expense_date: string;
  expense_concept_id: string;
  supplier_id: string | null;
  expense_subtotal: number;
  expense_isr: number;
  expense_iva: number;
  bank_account_id: string;
  expense_total: number;
  expense_invoice?: string;
  is_reconciliation_adjustment?: boolean;
}

export interface UpdateExpenseData {
  expense_name?: string;
  expense_date?: string;
  expense_concept_id?: string;
  supplier_id?: string;
  expense_subtotal?: number;
  expense_isr?: number;
  expense_iva?: number;
  bank_account_id?: string;
  expense_total?: number;
  expense_invoice?: string;
  is_reconciliation_adjustment?: boolean;
}

// Extended interface for display purposes with related data
export interface ExpenseWithDetails extends Expense {
  concept_name?: string;
  supplier_name?: string;
  bank_account_name?: string;
}