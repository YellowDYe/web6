import { supabase } from '../config/supabase';
import { BankAccountMovement, BankAccountMovementSummary, BankAccountDetails, DateFilterOption, DateRange } from '../types/bankAccountMovement';
import { bankAccountService } from './bankAccountService';

export class BankAccountMovementService {
  // Get movements for a specific bank account (from bank_account_movements view)
  async getMovementsForAccount(
    accountId: string,
    dateFilter: DateFilterOption = 'all',
    customRange?: DateRange
  ): Promise<BankAccountMovement[]> {
    try {
      // Apply date filters
      const dateRange = this.getDateRange(dateFilter, customRange);

      // Fetch movements from the bank_account_movements view
      let movementsQuery = supabase
        .from('bank_account_movements')
        .select('*')
        .eq('bank_account_id', accountId);

      if (dateRange) {
        movementsQuery = movementsQuery
          .gte('date', dateRange.start_date)
          .lte('date', dateRange.end_date);
      }

      const { data: movements, error: movementsError } = await movementsQuery.order('date', { ascending: false });

      if (movementsError) {
        throw new Error(`Error fetching movements: ${movementsError.message}`);
      }

      // Map to BankAccountMovement interface
      const mappedMovements: BankAccountMovement[] = (movements || []).map(m => ({
        id: m.movement_id,
        movement_id: m.movement_id,
        bank_account_id: m.bank_account_id,
        date: m.date,
        description: m.description,
        amount: m.type === 'expense' ? -Math.abs(m.amount) : m.amount,
        type: m.type as 'income' | 'expense',
        source_type: m.source_type as any,
        source_id: m.source_id,
        created_at: m.created_at
      }));

      return mappedMovements;
    } catch (error) {
      console.error('Error fetching account movements:', error);
      throw error;
    }
  }

  // Get account details with movements and calculated balance
  async getAccountDetails(
    accountId: string,
    dateFilter: DateFilterOption = 'all',
    customRange?: DateRange
  ): Promise<BankAccountDetails> {
    try {
      // Get account information
      const account = await bankAccountService.getAccountByAccountId(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      // Get filtered movements for display (balances come from database)
      const filteredMovements = await this.getMovementsForAccount(accountId, dateFilter, customRange);

      // Calculate current balance - find the most recent movement's balance
      const currentBalance = await this.calculateCurrentBalance(accountId);

      // Calculate summary from filtered movements
      const summary = this.calculateMovementSummary(filteredMovements);

      return {
        account,
        current_balance: currentBalance,
        movements: filteredMovements,
        summary
      };
    } catch (error) {
      console.error('Error fetching account details:', error);
      throw error;
    }
  }

  // Calculate current balance from account_balances history table
  private async calculateCurrentBalance(accountId: string): Promise<number> {
    try {
      // Query the current_account_balances view for the latest balance
      const { data: balanceData, error: balanceError } = await supabase
        .from('current_account_balances')
        .select('current_balance')
        .eq('account_id', accountId)
        .maybeSingle();

      if (balanceError) {
        console.error('Error fetching current balance from current_account_balances:', balanceError);

        // Fallback to account initial_balance
        const account = await bankAccountService.getAccountByAccountId(accountId);
        return account?.initial_balance || 0;
      }

      // If we found the balance, return it
      if (balanceData && balanceData.current_balance !== null) {
        return balanceData.current_balance;
      }

      // Otherwise fallback to initial balance
      const account = await bankAccountService.getAccountByAccountId(accountId);
      return account?.initial_balance || 0;
    } catch (error) {
      console.error('Error calculating current balance:', error);
      return 0;
    }
  }


  // Calculate movement summary
  private calculateMovementSummary(movements: BankAccountMovement[]): BankAccountMovementSummary {
    const summary = movements.reduce(
      (acc, movement) => {
        if (movement.type === 'income') {
          acc.total_income += movement.amount;
        } else {
          acc.total_expenses += Math.abs(movement.amount); // Convert negative to positive for display
        }
        acc.movement_count++;
        return acc;
      },
      {
        total_income: 0,
        total_expenses: 0,
        net_balance: 0,
        movement_count: 0
      }
    );

    summary.net_balance = summary.total_income - summary.total_expenses;
    return summary;
  }

  // Get date range based on filter option
  private getDateRange(dateFilter: DateFilterOption, customRange?: DateRange): DateRange | null {
    const today = new Date();
    
    switch (dateFilter) {
      case 'this_week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        return {
          start_date: startOfWeek.toISOString().split('T')[0],
          end_date: endOfWeek.toISOString().split('T')[0]
        };

      case 'this_month':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        return {
          start_date: startOfMonth.toISOString().split('T')[0],
          end_date: endOfMonth.toISOString().split('T')[0]
        };

      case 'last_month':
        const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        return {
          start_date: startOfLastMonth.toISOString().split('T')[0],
          end_date: endOfLastMonth.toISOString().split('T')[0]
        };

      case 'custom':
        return customRange || null;

      case 'all':
      default:
        return null;
    }
  }

  // Search movements by description
  async searchMovements(
    accountId: string,
    searchTerm: string,
    dateFilter: DateFilterOption = 'all',
    customRange?: DateRange
  ): Promise<BankAccountMovement[]> {
    try {
      // Get all movements for the account
      const movements = await this.getMovementsForAccount(accountId, dateFilter, customRange);

      // Filter by search term
      const filtered = movements.filter(movement =>
        movement.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        movement.source_id.toLowerCase().includes(searchTerm.toLowerCase())
      );

      return filtered;
    } catch (error) {
      console.error('Error searching account movements:', error);
      throw error;
    }
  }

  // Get calculated balance for a specific account
  async getCalculatedBalance(accountId: string): Promise<number> {
    return this.calculateCurrentBalance(accountId);
  }
}

export const bankAccountMovementService = new BankAccountMovementService();