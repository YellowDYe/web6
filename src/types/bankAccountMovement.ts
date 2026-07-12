export interface BankAccountMovement {
  id: string;
  movement_id: string;
  bank_account_id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  source_type: 'invoice' | 'expense' | 'income' | 'transfer_in' | 'transfer_out';
  source_id: string;
  customer_supplier_name?: string;
  created_at: string;
}

// Keep the old interface for backward compatibility
export interface DerivedBankAccountMovement extends BankAccountMovement {}

export interface BankAccountMovementSummary {
  total_income: number;
  total_expenses: number;
  net_balance: number;
  movement_count: number;
}

export interface BankAccountDetails {
  account: any;
  current_balance: number;
  movements: BankAccountMovement[];
  summary: BankAccountMovementSummary;
}

export type DateFilterOption = 'all' | 'this_week' | 'this_month' | 'last_month' | 'custom';

export interface DateRange {
  start_date: string;
  end_date: string;
}