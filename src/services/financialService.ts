import { supabase } from '../config/supabase';

export interface FinancialStats {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  profitMargin: number;
}

export interface MonthlyFinancialData {
  month: string; // Format: "MMM YYYY" (e.g., "Jan 2024")
  year: number;
  monthNumber: number; // 1-12
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  date: Date; // For sorting purposes
}

export interface MonthlyTaxData {
  month: string; // Format: "MMM YYYY" (e.g., "Jan 2024")
  year: number;
  monthNumber: number; // 1-12
  ivaCobrado: number; // IVA collected from invoices
  ivaPagado: number; // IVA paid in expenses
  isr: number; // ISR from expenses
  date: Date; // For sorting purposes
}

export interface ExpenseByCategoryData {
  categoryId: string;
  categoryName: string;
  totalAmount: number;
  percentage: number;
  color: string;
}

export interface ExpenseBySupplierData {
  supplierId: string;
  supplierName: string;
  totalAmount: number;
  percentage: number;
  color: string;
}

export interface MovementData {
  id: string;
  date: Date;
  type: 'income' | 'expense';
  description: string;
  amount: number;
  sourceType: 'invoice' | 'income' | 'expense';
}

export class FinancialService {
  // Format date as YYYY-MM-DD in local timezone to avoid timezone conversion issues
  private formatDateForQuery(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Get total income from invoices and incomes (excluding transfers between accounts)
  async getTotalIncome(): Promise<number> {
    try {
      const [invoicesResult, incomesResult] = await Promise.all([
        supabase
          .from('invoices')
          .select('total_amount')
          .eq('invoice_status', 'paid'),
        supabase
          .from('incomes')
          .select('income_amount')
          .eq('is_reconciliation_adjustment', false)
          .or('is_transfer.eq.false,is_transfer.is.null')
      ]);

      if (invoicesResult.error || incomesResult.error) {
        console.error('Error fetching total income:', invoicesResult.error || incomesResult.error);
        return 0;
      }

      const invoiceTotal = invoicesResult.data?.reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0) || 0;
      const incomeTotal = incomesResult.data?.reduce((sum, income) => sum + (income.income_amount || 0), 0) || 0;
      return invoiceTotal + incomeTotal;
    } catch (error) {
      console.error('Error calculating total income:', error);
      return 0;
    }
  }

  // Get total expenses (excluding transfers between accounts)
  async getTotalExpenses(): Promise<number> {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('expense_total')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      if (error) {
        console.error('Error fetching total expenses:', error);
        return 0;
      }

      const total = data?.reduce((sum, expense) => sum + (expense.expense_total || 0), 0) || 0;
      return total;
    } catch (error) {
      console.error('Error calculating total expenses:', error);
      return 0;
    }
  }

  // Get current month profit (income - expenses)
  async getCurrentMonthProfit(): Promise<number> {
    try {
      const [income, expenses] = await Promise.all([
        this.getCurrentMonthIncome(),
        this.getCurrentMonthExpenses()
      ]);

      return income - expenses;
    } catch (error) {
      console.error('Error calculating current month profit:', error);
      return 0;
    }
  }

  // Get current month income (excluding transfers between accounts)
  async getCurrentMonthIncome(): Promise<number> {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

      const startDateStr = this.formatDateForQuery(startOfMonth);
      const endDateStr = this.formatDateForQuery(nextMonth);

      console.log('getCurrentMonthIncome - Date Range:', startDateStr, 'to (exclusive)', endDateStr);

      const [invoicesResult, incomesResult] = await Promise.all([
        supabase
          .from('invoices')
          .select('total_amount, payment_date')
          .gte('payment_date', startDateStr)
          .lt('payment_date', endDateStr)
          .eq('invoice_status', 'paid')
          .not('payment_date', 'is', null),
        supabase
          .from('incomes')
          .select('income_amount')
          .gte('income_date', startDateStr)
          .lt('income_date', endDateStr)
          .eq('is_reconciliation_adjustment', false)
          .or('is_transfer.eq.false,is_transfer.is.null')
      ]);

      if (invoicesResult.error || incomesResult.error) {
        console.error('Error fetching current month income:', invoicesResult.error || incomesResult.error);
        return 0;
      }

      const invoiceTotal = invoicesResult.data?.reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0) || 0;
      const incomeTotal = incomesResult.data?.reduce((sum, income) => sum + (income.income_amount || 0), 0) || 0;

      const total = invoiceTotal + incomeTotal;
      console.log('getCurrentMonthIncome - Invoice Total:', invoiceTotal.toFixed(2), 'Income Total:', incomeTotal.toFixed(2), 'Grand Total:', total.toFixed(2));
      return total;
    } catch (error) {
      console.error('Error calculating current month income:', error);
      return 0;
    }
  }

  // Get current month expenses (excluding transfers between accounts)
  async getCurrentMonthExpenses(): Promise<number> {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

      const startDateStr = this.formatDateForQuery(startOfMonth);
      const endDateStr = this.formatDateForQuery(nextMonth);

      console.log('getCurrentMonthExpenses - Date Range:', startDateStr, 'to (exclusive)', endDateStr);

      const { data, error } = await supabase
        .from('expenses')
        .select('expense_total')
        .gte('expense_date', startDateStr)
        .lt('expense_date', endDateStr)
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      if (error) {
        console.error('Error fetching current month expenses:', error);
        return 0;
      }

      const total = data?.reduce((sum, expense) => sum + (expense.expense_total || 0), 0) || 0;

      console.log('getCurrentMonthExpenses - Total Expenses:', total.toFixed(2), 'Count:', data?.length || 0);
      return total;
    } catch (error) {
      console.error('Error calculating current month expenses:', error);
      return 0;
    }
  }

  // Get all financial stats in one call
  async getFinancialStats(): Promise<FinancialStats> {
    try {
      const [totalIncome, totalExpenses] = await Promise.all([
        this.getTotalIncome(),
        this.getTotalExpenses()
      ]);

      const netBalance = totalIncome - totalExpenses;
      const profitMargin = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

      return {
        totalIncome,
        totalExpenses,
        netBalance,
        profitMargin
      };
    } catch (error) {
      console.error('Error fetching financial stats:', error);
      return {
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
        profitMargin: 0
      };
    }
  }

  // Get monthly financial data for the last 12 months
  async getMonthlyFinancialData(): Promise<MonthlyFinancialData[]> {
    try {
      const now = new Date();
      const monthlyData = this.generateEmptyMonthlyData();

      console.log('getMonthlyFinancialData - Querying each month individually with database-level aggregation');

      // Query each month individually using database-level date filtering
      await Promise.all(
        monthlyData.map(async (monthData) => {
          // Calculate the first day of this month and the first day of next month
          const startOfMonth = new Date(monthData.year, monthData.monthNumber - 1, 1);
          const startOfNextMonth = new Date(monthData.year, monthData.monthNumber, 1);

          const startDateStr = this.formatDateForQuery(startOfMonth);
          const endDateStr = this.formatDateForQuery(startOfNextMonth);

          // Query invoices for this month
          const [invoicesResult, incomesResult, expensesResult] = await Promise.all([
            supabase
              .from('invoices')
              .select('total_amount')
              .gte('payment_date', startDateStr)
              .lt('payment_date', endDateStr)
              .eq('invoice_status', 'paid')
              .not('payment_date', 'is', null),
            supabase
              .from('incomes')
              .select('income_amount')
              .gte('income_date', startDateStr)
              .lt('income_date', endDateStr)
              .eq('is_reconciliation_adjustment', false)
              .or('is_transfer.eq.false,is_transfer.is.null'),
            supabase
              .from('expenses')
              .select('expense_total')
              .gte('expense_date', startDateStr)
              .lt('expense_date', endDateStr)
              .eq('is_reconciliation_adjustment', false)
              .or('is_transfer.eq.false,is_transfer.is.null')
          ]);

          if (invoicesResult.error || incomesResult.error || expensesResult.error) {
            console.error(`Error fetching data for ${monthData.month}:`, invoicesResult.error || incomesResult.error || expensesResult.error);
            return;
          }

          // Aggregate totals using database results directly
          const invoiceTotal = invoicesResult.data?.reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0) || 0;
          const incomeTotal = incomesResult.data?.reduce((sum, income) => sum + (income.income_amount || 0), 0) || 0;
          const expenseTotal = expensesResult.data?.reduce((sum, expense) => sum + (expense.expense_total || 0), 0) || 0;

          monthData.totalIncome = invoiceTotal + incomeTotal;
          monthData.totalExpenses = expenseTotal;
          monthData.netBalance = monthData.totalIncome - monthData.totalExpenses;

          console.log(`${monthData.month} (${startDateStr} to ${endDateStr}): Invoices=${invoiceTotal.toFixed(2)} (${invoicesResult.data?.length || 0}), Incomes=${incomeTotal.toFixed(2)} (${incomesResult.data?.length || 0}), Total Income=${monthData.totalIncome.toFixed(2)}, Expenses=${monthData.totalExpenses.toFixed(2)} (${expensesResult.data?.length || 0})`);
        })
      );

      // Log detailed summary for verification
      console.log('Monthly Financial Data Summary (Last 12 Months):');
      monthlyData.forEach(month => {
        console.log(`${month.month}: Income=${month.totalIncome.toFixed(2)}, Expenses=${month.totalExpenses.toFixed(2)}, Balance=${month.netBalance.toFixed(2)}`);
      });

      return monthlyData;
    } catch (error) {
      console.error('Error processing monthly financial data:', error);
      return this.generateEmptyMonthlyData();
    }
  }

  // Generate empty monthly data structure for the last 12 months
  private generateEmptyMonthlyData(): MonthlyFinancialData[] {
    const now = new Date();
    const monthlyData: MonthlyFinancialData[] = [];
    
    // Generate data for the last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('es-ES', { month: 'short' });
      const year = date.getFullYear();
      const monthNumber = date.getMonth() + 1;
      
      monthlyData.push({
        month: `${monthName} ${year}`,
        year,
        monthNumber,
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
        date
      });
    }
    
    return monthlyData;
  }

  // Calculate trend percentage compared to previous month
  async getMonthlyTrends(): Promise<{
    incomeTrend: number;
    expensesTrend: number;
    balanceTrend: number;
  }> {
    try {
      const monthlyData = await this.getMonthlyFinancialData();

      if (monthlyData.length < 2) {
        return { incomeTrend: 0, expensesTrend: 0, balanceTrend: 0 };
      }

      const currentMonth = monthlyData[monthlyData.length - 1];
      const previousMonth = monthlyData[monthlyData.length - 2];

      const calculateTrend = (current: number, previous: number): number => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
      };

      return {
        incomeTrend: calculateTrend(currentMonth.totalIncome, previousMonth.totalIncome),
        expensesTrend: calculateTrend(currentMonth.totalExpenses, previousMonth.totalExpenses),
        balanceTrend: calculateTrend(currentMonth.netBalance, previousMonth.netBalance)
      };
    } catch (error) {
      console.error('Error calculating monthly trends:', error);
      return { incomeTrend: 0, expensesTrend: 0, balanceTrend: 0 };
    }
  }

  // Get monthly tax data for the last 12 months
  async getMonthlyTaxData(): Promise<MonthlyTaxData[]> {
    try {
      const monthlyTaxData = this.generateEmptyMonthlyTaxData();

      await Promise.all(
        monthlyTaxData.map(async (monthData) => {
          const startOfMonth = new Date(monthData.year, monthData.monthNumber - 1, 1);
          const startOfNextMonth = new Date(monthData.year, monthData.monthNumber, 1);

          const startDateStr = this.formatDateForQuery(startOfMonth);
          const endDateStr = this.formatDateForQuery(startOfNextMonth);

          const [invoicesResult, expensesResult] = await Promise.all([
            supabase
              .from('invoices')
              .select('tax_amount, delivery_tax_amount')
              .gte('payment_date', startDateStr)
              .lt('payment_date', endDateStr)
              .eq('invoice_status', 'paid')
              .not('payment_date', 'is', null),
            supabase
              .from('expenses')
              .select('expense_iva, expense_isr')
              .gte('expense_date', startDateStr)
              .lt('expense_date', endDateStr)
              .eq('is_reconciliation_adjustment', false)
              .or('is_transfer.eq.false,is_transfer.is.null')
          ]);

          if (invoicesResult.error || expensesResult.error) {
            console.error(`Error fetching tax data for ${monthData.month}:`, invoicesResult.error || expensesResult.error);
            return;
          }

          if (invoicesResult.data) {
            monthData.ivaCobrado = invoicesResult.data.reduce(
              (sum, invoice) => sum + (invoice.tax_amount || 0) + (invoice.delivery_tax_amount || 0),
              0
            );
          }

          if (expensesResult.data) {
            monthData.ivaPagado = expensesResult.data.reduce(
              (sum, expense) => sum + (expense.expense_iva || 0),
              0
            );
            monthData.isr = expensesResult.data.reduce(
              (sum, expense) => sum + (expense.expense_isr || 0),
              0
            );
          }
        })
      );

      return monthlyTaxData;
    } catch (error) {
      console.error('Error processing monthly tax data:', error);
      return this.generateEmptyMonthlyTaxData();
    }
  }

  // Generate empty monthly tax data structure for the last 12 months
  private generateEmptyMonthlyTaxData(): MonthlyTaxData[] {
    const now = new Date();
    const monthlyTaxData: MonthlyTaxData[] = [];

    // Generate data for the last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('es-ES', { month: 'short' });
      const year = date.getFullYear();
      const monthNumber = date.getMonth() + 1;

      monthlyTaxData.push({
        month: `${monthName} ${year}`,
        year,
        monthNumber,
        ivaCobrado: 0,
        ivaPagado: 0,
        isr: 0,
        date
      });
    }

    return monthlyTaxData;
  }

  // Get current month tax totals
  async getCurrentMonthTaxTotals(): Promise<{
    ivaCobrado: number;
    ivaPagado: number;
    isr: number;
  }> {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

      const startDateStr = this.formatDateForQuery(startOfMonth);
      const endDateStr = this.formatDateForQuery(nextMonth);

      const [invoicesResult, expensesResult] = await Promise.all([
        supabase
          .from('invoices')
          .select('tax_amount, delivery_tax_amount')
          .gte('payment_date', startDateStr)
          .lt('payment_date', endDateStr)
          .eq('invoice_status', 'paid')
          .not('payment_date', 'is', null),
        supabase
          .from('expenses')
          .select('expense_iva, expense_isr')
          .gte('expense_date', startDateStr)
          .lt('expense_date', endDateStr)
          .eq('is_reconciliation_adjustment', false)
          .or('is_transfer.eq.false,is_transfer.is.null')
      ]);

      let ivaCobrado = 0;
      let ivaPagado = 0;
      let isr = 0;

      if (invoicesResult.data) {
        ivaCobrado = invoicesResult.data.reduce((sum, invoice) =>
          sum + (invoice.tax_amount || 0) + (invoice.delivery_tax_amount || 0), 0
        );
      }

      if (expensesResult.data) {
        ivaPagado = expensesResult.data.reduce((sum, expense) => sum + (expense.expense_iva || 0), 0);
        isr = expensesResult.data.reduce((sum, expense) => sum + (expense.expense_isr || 0), 0);
      }

      return { ivaCobrado, ivaPagado, isr };
    } catch (error) {
      console.error('Error fetching current month tax totals:', error);
      return { ivaCobrado: 0, ivaPagado: 0, isr: 0 };
    }
  }

  // Get financial stats filtered by date range
  async getFinancialStatsByDateRange(startDate?: Date, endDate?: Date): Promise<FinancialStats> {
    try {
      let invoiceQuery = supabase
        .from('invoices')
        .select('total_amount')
        .eq('invoice_status', 'paid');

      let incomeQuery = supabase
        .from('incomes')
        .select('income_amount')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      let expenseQuery = supabase
        .from('expenses')
        .select('expense_total')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      if (startDate) {
        const startDateStr = this.formatDateForQuery(startDate);
        invoiceQuery = invoiceQuery.gte('payment_date', startDateStr);
        incomeQuery = incomeQuery.gte('income_date', startDateStr);
        expenseQuery = expenseQuery.gte('expense_date', startDateStr);
      }

      if (endDate) {
        // Use next day for exclusive end date comparison
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const endDateStr = this.formatDateForQuery(nextDay);

        invoiceQuery = invoiceQuery.lt('payment_date', endDateStr);
        incomeQuery = incomeQuery.lt('income_date', endDateStr);
        expenseQuery = expenseQuery.lt('expense_date', endDateStr);
      }

      // Filter out invoices without payment dates
      invoiceQuery = invoiceQuery.not('payment_date', 'is', null);

      const [invoiceResult, incomeResult, expenseResult] = await Promise.all([
        invoiceQuery,
        incomeQuery,
        expenseQuery
      ]);

      if (invoiceResult.error || incomeResult.error || expenseResult.error) {
        console.error('Error fetching financial stats by date range:', invoiceResult.error || incomeResult.error || expenseResult.error);
        return {
          totalIncome: 0,
          totalExpenses: 0,
          netBalance: 0,
          profitMargin: 0
        };
      }

      const invoiceTotal = invoiceResult.data?.reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0) || 0;
      const incomeTotal = incomeResult.data?.reduce((sum, income) => sum + (income.income_amount || 0), 0) || 0;
      const totalIncome = invoiceTotal + incomeTotal;
      const totalExpenses = expenseResult.data?.reduce((sum, expense) => sum + (expense.expense_total || 0), 0) || 0;
      const netBalance = totalIncome - totalExpenses;
      const profitMargin = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

      console.log('getFinancialStatsByDateRange - Results:', {
        startDate: startDate ? this.formatDateForQuery(startDate) : 'N/A',
        endDate: endDate ? this.formatDateForQuery(endDate) : 'N/A',
        invoiceTotal: invoiceTotal.toFixed(2),
        incomeTotal: incomeTotal.toFixed(2),
        totalIncome: totalIncome.toFixed(2),
        totalExpenses: totalExpenses.toFixed(2)
      });

      return {
        totalIncome,
        totalExpenses,
        netBalance,
        profitMargin
      };
    } catch (error) {
      console.error('Error calculating financial stats by date range:', error);
      return {
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
        profitMargin: 0
      };
    }
  }

  // Get previous period stats for comparison using proper calendar logic
  async getPreviousPeriodStats(startDate?: Date, endDate?: Date): Promise<{ totalIncome: number; totalExpenses: number }> {
    try {
      if (!startDate || !endDate) {
        return { totalIncome: 0, totalExpenses: 0 };
      }

      // Detect period type and calculate previous period using calendar logic
      const periodType = this.detectPeriodType(startDate, endDate);
      const { previousStartDate, previousEndDate } = this.calculatePreviousPeriod(startDate, endDate, periodType);

      console.log('getPreviousPeriodStats - Period Type:', periodType);
      console.log('getPreviousPeriodStats - Current Period:', this.formatDateForQuery(startDate), 'to', this.formatDateForQuery(endDate));
      console.log('getPreviousPeriodStats - Previous Period:', this.formatDateForQuery(previousStartDate), 'to', this.formatDateForQuery(previousEndDate));

      const stats = await this.getFinancialStatsByDateRange(previousStartDate, previousEndDate);

      return {
        totalIncome: stats.totalIncome,
        totalExpenses: stats.totalExpenses
      };
    } catch (error) {
      console.error('Error calculating previous period stats:', error);
      return { totalIncome: 0, totalExpenses: 0 };
    }
  }

  // Detect whether the period is a calendar month, week, or custom range
  private detectPeriodType(startDate: Date, endDate: Date): 'month' | 'week' | 'days' {
    // Check if it's a calendar month (starts on 1st and ends on last day of month)
    const isFirstDayOfMonth = startDate.getDate() === 1;
    const lastDayOfMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate();
    const isLastDayOfMonth = endDate.getDate() === lastDayOfMonth;
    const sameMonth = startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear();

    if (isFirstDayOfMonth && isLastDayOfMonth && sameMonth) {
      return 'month';
    }

    // Check if it's a week (7 days)
    const daysDiff = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (daysDiff === 7) {
      return 'week';
    }

    // Otherwise it's a custom day range
    return 'days';
  }

  // Calculate previous period based on type
  private calculatePreviousPeriod(startDate: Date, endDate: Date, periodType: 'month' | 'week' | 'days'): { previousStartDate: Date; previousEndDate: Date } {
    if (periodType === 'month') {
      // For months, go back one calendar month
      const previousMonth = startDate.getMonth() - 1;
      const previousYear = previousMonth < 0 ? startDate.getFullYear() - 1 : startDate.getFullYear();
      const adjustedMonth = previousMonth < 0 ? 11 : previousMonth;

      const previousStartDate = new Date(previousYear, adjustedMonth, 1);
      const previousEndDate = new Date(previousYear, adjustedMonth + 1, 0); // Last day of previous month

      return { previousStartDate, previousEndDate };
    } else if (periodType === 'week') {
      // For weeks, go back 7 days
      const previousEndDate = new Date(startDate);
      previousEndDate.setDate(startDate.getDate() - 1);

      const previousStartDate = new Date(previousEndDate);
      previousStartDate.setDate(previousEndDate.getDate() - 6);

      return { previousStartDate, previousEndDate };
    } else {
      // For custom day ranges, go back by the same number of days
      const daysDiff = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

      const previousEndDate = new Date(startDate);
      previousEndDate.setDate(startDate.getDate() - 1);

      const previousStartDate = new Date(previousEndDate);
      previousStartDate.setDate(previousEndDate.getDate() - daysDiff);

      return { previousStartDate, previousEndDate };
    }
  }

  // Get tax totals filtered by date range
  async getTaxTotalsByDateRange(startDate?: Date, endDate?: Date): Promise<{
    ivaCobrado: number;
    ivaPagado: number;
    isr: number;
  }> {
    try {
      let invoiceQuery = supabase
        .from('invoices')
        .select('tax_amount, delivery_tax_amount')
        .eq('invoice_status', 'paid');

      let expenseQuery = supabase
        .from('expenses')
        .select('expense_iva, expense_isr')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      if (startDate) {
        const startDateStr = this.formatDateForQuery(startDate);
        invoiceQuery = invoiceQuery.gte('payment_date', startDateStr);
        expenseQuery = expenseQuery.gte('expense_date', startDateStr);
      }

      if (endDate) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const endDateStr = this.formatDateForQuery(nextDay);

        invoiceQuery = invoiceQuery.lt('payment_date', endDateStr);
        expenseQuery = expenseQuery.lt('expense_date', endDateStr);
      }

      // Filter out invoices without payment dates
      invoiceQuery = invoiceQuery.not('payment_date', 'is', null);

      const [invoicesResult, expensesResult] = await Promise.all([
        invoiceQuery,
        expenseQuery
      ]);

      let ivaCobrado = 0;
      let ivaPagado = 0;
      let isr = 0;

      if (invoicesResult.data) {
        ivaCobrado = invoicesResult.data.reduce((sum, invoice) =>
          sum + (invoice.tax_amount || 0) + (invoice.delivery_tax_amount || 0), 0
        );
      }

      if (expensesResult.data) {
        ivaPagado = expensesResult.data.reduce((sum, expense) => sum + (expense.expense_iva || 0), 0);
        isr = expensesResult.data.reduce((sum, expense) => sum + (expense.expense_isr || 0), 0);
      }

      return { ivaCobrado, ivaPagado, isr };
    } catch (error) {
      console.error('Error fetching tax totals by date range:', error);
      return { ivaCobrado: 0, ivaPagado: 0, isr: 0 };
    }
  }

  // Get expenses grouped by category with optional date range
  async getExpensesByCategory(startDate?: Date, endDate?: Date): Promise<ExpenseByCategoryData[]> {
    try {
      let query = supabase
        .from('expenses')
        .select(`
          expense_total,
          expense_concept_id,
          expense_concepts!expenses_expense_concept_id_fkey(
            expense_concept_id,
            expense_concept_name
          )
        `)
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      // Apply date filters if provided
      if (startDate) {
        query = query.gte('expense_date', this.formatDateForQuery(startDate));
      }
      if (endDate) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        query = query.lt('expense_date', this.formatDateForQuery(nextDay));
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching expenses by category:', error);
        return [];
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Group expenses by category (transfers already filtered by is_transfer flag)
      const categoryMap = new Map<string, { name: string; total: number }>();

      data.forEach((expense) => {
        const conceptId = expense.expense_concept_id;
        const conceptName = expense.expense_concepts?.expense_concept_name || 'Sin categoría';
        const amount = expense.expense_total || 0;

        if (categoryMap.has(conceptId)) {
          const existing = categoryMap.get(conceptId)!;
          existing.total += amount;
        } else {
          categoryMap.set(conceptId, {
            name: conceptName,
            total: amount
          });
        }
      });

      // Calculate total for percentages
      const totalExpenses = Array.from(categoryMap.values()).reduce(
        (sum, cat) => sum + cat.total,
        0
      );

      // Color palette for categories (avoiding purple/indigo)
      const colorPalette = [
        '#EF4444', // red-500
        '#F59E0B', // amber-500
        '#10B981', // emerald-500
        '#3B82F6', // blue-500
        '#EC4899', // pink-500
        '#14B8A6', // teal-500
        '#F97316', // orange-500
        '#06B6D4', // cyan-500
        '#84CC16', // lime-500
        '#F43F5E', // rose-500
        '#0EA5E9', // sky-500
        '#22C55E', // green-500
      ];

      // Convert to array and add percentages and colors
      const result: ExpenseByCategoryData[] = Array.from(categoryMap.entries())
        .map(([id, data], index) => ({
          categoryId: id,
          categoryName: data.name,
          totalAmount: data.total,
          percentage: totalExpenses > 0 ? (data.total / totalExpenses) * 100 : 0,
          color: colorPalette[index % colorPalette.length]
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount); // Sort by amount descending

      return result;
    } catch (error) {
      console.error('Error processing expenses by category:', error);
      return [];
    }
  }

  async getExpensesBySupplier(startDate?: Date, endDate?: Date): Promise<ExpenseBySupplierData[]> {
    try {
      let query = supabase
        .from('expenses')
        .select(`
          expense_total,
          supplier_id,
          suppliers!expenses_supplier_id_fkey(
            supplier_id,
            supplier_name
          )
        `)
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      // Apply date filters if provided
      if (startDate) {
        query = query.gte('expense_date', this.formatDateForQuery(startDate));
      }
      if (endDate) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        query = query.lt('expense_date', this.formatDateForQuery(nextDay));
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching expenses by supplier:', error);
        return [];
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Group expenses by supplier
      const supplierMap = new Map<string, { name: string; total: number }>();

      data.forEach((expense) => {
        const supplierId = expense.supplier_id || 'no_supplier';
        const supplierName = expense.suppliers?.supplier_name || 'Sin proveedor';
        const amount = expense.expense_total || 0;

        if (supplierMap.has(supplierId)) {
          const existing = supplierMap.get(supplierId)!;
          existing.total += amount;
        } else {
          supplierMap.set(supplierId, {
            name: supplierName,
            total: amount
          });
        }
      });

      // Calculate total for percentages
      const totalExpenses = Array.from(supplierMap.values()).reduce(
        (sum, sup) => sum + sup.total,
        0
      );

      // Color palette for suppliers (avoiding purple/indigo)
      const colorPalette = [
        '#EF4444', // red-500
        '#F59E0B', // amber-500
        '#10B981', // emerald-500
        '#3B82F6', // blue-500
        '#EC4899', // pink-500
        '#14B8A6', // teal-500
        '#F97316', // orange-500
        '#06B6D4', // cyan-500
        '#84CC16', // lime-500
        '#F43F5E', // rose-500
        '#0EA5E9', // sky-500
        '#22C55E', // green-500
      ];

      // Convert to array and add percentages and colors
      const result: ExpenseBySupplierData[] = Array.from(supplierMap.entries())
        .map(([id, data], index) => ({
          supplierId: id,
          supplierName: data.name,
          totalAmount: data.total,
          percentage: totalExpenses > 0 ? (data.total / totalExpenses) * 100 : 0,
          color: colorPalette[index % colorPalette.length]
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount); // Sort by amount descending

      return result;
    } catch (error) {
      console.error('Error processing expenses by supplier:', error);
      return [];
    }
  }

  async getMovementsByDateRange(startDate?: Date, endDate?: Date): Promise<MovementData[]> {
    try {
      const movements: MovementData[] = [];

      let invoiceQuery = supabase
        .from('invoices')
        .select('id, payment_date, invoice_id, customer_name, total_amount, order_id')
        .eq('invoice_status', 'paid')
        .not('payment_date', 'is', null);

      let expenseQuery = supabase
        .from('expenses')
        .select('id, expense_date, expense_name, expense_total, expense_id')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      let incomeQuery = supabase
        .from('incomes')
        .select('id, income_date, income_description, income_amount, income_id')
        .eq('is_reconciliation_adjustment', false)
        .or('is_transfer.eq.false,is_transfer.is.null');

      if (startDate) {
        const startDateStr = this.formatDateForQuery(startDate);
        invoiceQuery = invoiceQuery.gte('payment_date', startDateStr);
        expenseQuery = expenseQuery.gte('expense_date', startDateStr);
        incomeQuery = incomeQuery.gte('income_date', startDateStr);
      }

      if (endDate) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const endDateStr = this.formatDateForQuery(nextDay);

        invoiceQuery = invoiceQuery.lt('payment_date', endDateStr);
        expenseQuery = expenseQuery.lt('expense_date', endDateStr);
        incomeQuery = incomeQuery.lt('income_date', endDateStr);
      }

      const [invoicesResult, expensesResult, incomesResult] = await Promise.all([
        invoiceQuery,
        expenseQuery,
        incomeQuery
      ]);

      if (invoicesResult.data) {
        invoicesResult.data.forEach(invoice => {
          if (!invoice.payment_date) return;
          const description = `${invoice.customer_name} - ${invoice.invoice_id}`;
          movements.push({
            id: invoice.id,
            date: this.parseLocalDate(invoice.payment_date),
            type: 'income',
            description: description,
            amount: invoice.total_amount || 0,
            sourceType: 'invoice'
          });
        });
      }

      if (incomesResult.data) {
        incomesResult.data.forEach(income => {
          movements.push({
            id: income.id,
            date: this.parseLocalDate(income.income_date),
            type: 'income',
            description: income.income_description || `Ingreso ${income.income_id}`,
            amount: income.income_amount || 0,
            sourceType: 'income'
          });
        });
      }

      if (expensesResult.data) {
        expensesResult.data.forEach(expense => {
          movements.push({
            id: expense.id,
            date: this.parseLocalDate(expense.expense_date),
            type: 'expense',
            description: expense.expense_name || `Gasto ${expense.expense_id}`,
            amount: expense.expense_total || 0,
            sourceType: 'expense'
          });
        });
      }

      movements.sort((a, b) => b.date.getTime() - a.date.getTime());

      return movements;
    } catch (error) {
      console.error('Error fetching movements by date range:', error);
      return [];
    }
  }

  private parseLocalDate(dateString: string | Date): Date {
    // Handle null or undefined
    if (!dateString) {
      console.warn('parseLocalDate received null/undefined, returning current date');
      return new Date();
    }

    // If it's already a Date object, extract local date components directly
    // This avoids timezone conversion issues
    if (dateString instanceof Date) {
      const year = dateString.getFullYear();
      const month = dateString.getMonth();
      const day = dateString.getDate();

      // Create date at noon local time to avoid timezone issues
      const result = new Date(year, month, day, 12, 0, 0);

      // Sample logging to verify correct parsing
      if (Math.random() < 0.05) {
        console.log(`parseLocalDate: Date object -> ${year}-${month + 1}-${day} (${result.toLocaleDateString('es-MX')})`);
      }

      return result;
    }

    // Convert to string if it's not already
    const dateStr = String(dateString);

    // Extract date portion from timestamp
    // Handles multiple formats:
    // - "2026-02-15 20:40:06.685499-06" -> "2026-02-15"
    // - "2026-02-15T20:40:06.685-06:00" -> "2026-02-15"
    // - "2026-02-15T20:40:06Z" -> "2026-02-15"
    // - "2026-02-15" -> "2026-02-15"
    const datePortion = dateStr.split('T')[0].split(' ')[0];

    // Parse the date components
    const parts = datePortion.split('-');
    if (parts.length !== 3) {
      console.error('Invalid date format:', dateString);
      return new Date();
    }

    const [year, month, day] = parts.map(Number);

    // Validate the date components
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      console.error('Invalid date components:', dateString);
      return new Date();
    }

    // Create date at noon local time to avoid timezone issues
    const result = new Date(year, month - 1, day, 12, 0, 0);

    // Sample logging to verify correct parsing
    if (Math.random() < 0.01) {
      console.log(`parseLocalDate: String "${dateStr.substring(0, 30)}" -> ${year}-${month}-${day} (${result.toLocaleDateString('es-MX')})`);
    }

    return result;
  }

  // Get transfers between accounts by date range
  async getTransfersByDateRange(startDate?: Date, endDate?: Date): Promise<{
    transfers: Array<{
      id: string;
      date: Date;
      sourceAccount: string;
      destinationAccount: string;
      amount: number;
      description: string;
    }>;
    totalAmount: number;
  }> {
    try {
      let expenseQuery = supabase
        .from('expenses')
        .select(`
          expense_id,
          expense_date,
          expense_name,
          expense_total,
          bank_account_id,
          bank_accounts!expenses_bank_account_id_fkey(account_name)
        `)
        .eq('is_reconciliation_adjustment', false)
        .eq('is_transfer', true);

      if (startDate) {
        expenseQuery = expenseQuery.gte('expense_date', this.formatDateForQuery(startDate));
      }
      if (endDate) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        expenseQuery = expenseQuery.lt('expense_date', this.formatDateForQuery(nextDay));
      }

      const { data, error } = await expenseQuery;

      if (error) {
        console.error('Error fetching transfers:', error);
        return { transfers: [], totalAmount: 0 };
      }

      // Extract account information from description
      const transfers = data
        ?.map(expense => {
          // Extract destination account from description
          // Format: "Description - De {source} a {destination}"
          const match = expense.expense_name?.match(/De\s+(.+?)\s+a\s+(.+?)$/);
          const sourceAccount = match ? match[1] : expense.bank_accounts?.account_name || 'Desconocida';
          const destinationAccount = match ? match[2] : 'Desconocida';

          return {
            id: expense.expense_id,
            date: this.parseLocalDate(expense.expense_date),
            sourceAccount,
            destinationAccount,
            amount: expense.expense_total || 0,
            description: expense.expense_name || ''
          };
        }) || [];

      const totalAmount = transfers.reduce((sum, transfer) => sum + transfer.amount, 0);

      return {
        transfers: transfers.sort((a, b) => b.date.getTime() - a.date.getTime()),
        totalAmount
      };
    } catch (error) {
      console.error('Error processing transfers:', error);
      return { transfers: [], totalAmount: 0 };
    }
  }

  async getExcelReportData(
    startDate: Date,
    endDate: Date,
    bankAccountId?: string
  ): Promise<{ incomes: import('../utils/excelExport').IncomeReportRow[]; expenses: import('../utils/excelExport').ExpenseReportRow[] }> {
    const startDateStr = this.formatDateForQuery(startDate);
    const nextDay = new Date(endDate);
    nextDay.setDate(nextDay.getDate() + 1);
    const endDateStr = this.formatDateForQuery(nextDay);

    let invoiceQuery = supabase
      .from('invoices')
      .select('payment_date, customer_name, invoice_id, total_amount, tax_amount, delivery_tax_amount, bank_account_id, bank_accounts!invoices_bank_account_id_fkey(account_name)')
      .eq('invoice_status', 'paid')
      .not('payment_date', 'is', null)
      .gte('payment_date', startDateStr)
      .lt('payment_date', endDateStr);

    let incomeQuery = supabase
      .from('incomes')
      .select('income_date, income_description, income_amount, bank_account_id, bank_accounts!incomes_bank_account_id_fkey(account_name)')
      .eq('is_reconciliation_adjustment', false)
      .or('is_transfer.eq.false,is_transfer.is.null')
      .gte('income_date', startDateStr)
      .lt('income_date', endDateStr);

    let expenseQuery = supabase
      .from('expenses')
      .select('expense_date, expense_name, expense_subtotal, expense_iva, expense_isr, expense_total, expense_invoice, bank_account_id, expense_concepts!expenses_expense_concept_id_fkey(expense_concept_name), suppliers!expenses_supplier_id_fkey(supplier_name), bank_accounts!expenses_bank_account_id_fkey(account_name)')
      .eq('is_reconciliation_adjustment', false)
      .or('is_transfer.eq.false,is_transfer.is.null')
      .gte('expense_date', startDateStr)
      .lt('expense_date', endDateStr);

    if (bankAccountId) {
      invoiceQuery = invoiceQuery.eq('bank_account_id', bankAccountId);
      incomeQuery = incomeQuery.eq('bank_account_id', bankAccountId);
      expenseQuery = expenseQuery.eq('bank_account_id', bankAccountId);
    }

    const [invoicesResult, incomesResult, expensesResult] = await Promise.all([
      invoiceQuery,
      incomeQuery,
      expenseQuery,
    ]);

    const incomes: import('../utils/excelExport').IncomeReportRow[] = [];

    if (invoicesResult.data) {
      for (const inv of invoicesResult.data) {
        incomes.push({
          date: inv.payment_date!,
          description: `${inv.customer_name} - ${inv.invoice_id}`,
          amount: inv.total_amount || 0,
          iva: (inv.tax_amount || 0) + (inv.delivery_tax_amount || 0),
          sourceType: 'invoice',
          bankAccountName: (inv.bank_accounts as any)?.account_name || '',
        });
      }
    }

    if (incomesResult.data) {
      for (const inc of incomesResult.data) {
        incomes.push({
          date: inc.income_date,
          description: inc.income_description || '',
          amount: inc.income_amount || 0,
          iva: 0,
          sourceType: 'income',
          bankAccountName: (inc.bank_accounts as any)?.account_name || '',
        });
      }
    }

    incomes.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const expenses: import('../utils/excelExport').ExpenseReportRow[] = [];

    if (expensesResult.data) {
      for (const exp of expensesResult.data) {
        expenses.push({
          date: exp.expense_date,
          name: exp.expense_name || '',
          conceptName: (exp.expense_concepts as any)?.expense_concept_name || '',
          supplierName: (exp.suppliers as any)?.supplier_name || '',
          subtotal: exp.expense_subtotal || 0,
          iva: exp.expense_iva || 0,
          isr: exp.expense_isr || 0,
          total: exp.expense_total || 0,
          invoiceNumber: exp.expense_invoice || '',
          bankAccountName: (exp.bank_accounts as any)?.account_name || '',
        });
      }
    }

    expenses.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return { incomes, expenses };
  }
}

export const financialService = new FinancialService();