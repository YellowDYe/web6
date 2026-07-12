import { supabase } from '../config/supabase';

export interface DashboardStats {
  totalCustomers: number;
  totalOrders: number;
}

export interface MonthlyOrderData {
  month: string; // Format: "MMM YYYY" (e.g., "Jan 2024")
  year: number;
  monthNumber: number; // 1-12
  orderCount: number;
  date: Date; // For sorting purposes
}

export class DashboardService {
  // Get total number of customers
  async getTotalCustomers(): Promise<number> {
    const { count, error } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error('Error fetching customer count:', error);
      return 0;
    }

    return count || 0;
  }

  // Get total number of orders
  async getTotalOrders(): Promise<number> {
    const { count, error } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error('Error fetching order count:', error);
      return 0;
    }

    return count || 0;
  }


  // Get all dashboard stats in one call
  async getDashboardStats(): Promise<DashboardStats> {
    try {
      const [totalCustomers, totalOrders] = await Promise.all([
        this.getTotalCustomers(),
        this.getTotalOrders()
      ]);

      return {
        totalCustomers,
        totalOrders
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalCustomers: 0,
        totalOrders: 0
      };
    }
  }

  // Get monthly order data for the last 12 months
  async getMonthlyOrderData(): Promise<MonthlyOrderData[]> {
    try {
      // Use database aggregation function to avoid row limits
      // This is much more efficient than fetching all orders and counting client-side
      const { data: monthlyResults, error } = await supabase
        .rpc('get_monthly_order_counts', { months_back: 11 });

      if (error) {
        console.error('Error fetching monthly order counts:', error);
        return this.generateEmptyMonthlyData();
      }

      // Generate all 12 months with zero counts
      const monthlyData = this.generateEmptyMonthlyData();

      // Map database results to our monthly data structure
      if (monthlyResults && Array.isArray(monthlyResults)) {
        monthlyResults.forEach((result: { year: number; month: number; order_count: number }) => {
          const monthData = monthlyData.find(m =>
            m.year === result.year &&
            m.monthNumber === result.month
          );

          if (monthData) {
            monthData.orderCount = result.order_count;
          }
        });
      }

      return monthlyData;
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        console.error('Network error fetching monthly order data: Failed to fetch - connection issue');
      } else {
        console.error('Error fetching monthly order data:', error);
      }
      return this.generateEmptyMonthlyData();
    }
  }

  // Generate empty monthly data structure for the last 12 months
  private generateEmptyMonthlyData(): MonthlyOrderData[] {
    const now = new Date();
    const monthlyData: MonthlyOrderData[] = [];
    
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
        orderCount: 0,
        date
      });
    }
    
    return monthlyData;
  }
}

export const dashboardService = new DashboardService();