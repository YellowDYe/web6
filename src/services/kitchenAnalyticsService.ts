import { supabase } from '../config/supabase';

export interface WeeklyDishesData {
  week_id: string;
  week_name: string;
  week_date: string;
  total_dishes: number;
  total_orders: number;
}

export class KitchenAnalyticsService {
  async getWeeklyDishesReport(): Promise<WeeklyDishesData[]> {
    try {
      const { data, error } = await supabase.rpc('get_weekly_dishes_report');

      if (error) {
        console.error('Error fetching weekly dishes report:', error);

        const fallbackData = await this.getFallbackWeeklyDishesReport();
        return fallbackData;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getWeeklyDishesReport:', error);
      return [];
    }
  }

  private async getFallbackWeeklyDishesReport(): Promise<WeeklyDishesData[]> {
    try {
      const fiftyTwoWeeksAgo = new Date();
      fiftyTwoWeeksAgo.setDate(fiftyTwoWeeksAgo.getDate() - (52 * 7));

      const { data: weeksData, error: weeksError } = await supabase
        .from('weeks')
        .select('week_id, week_name, week_date')
        .gte('week_date', fiftyTwoWeeksAgo.toISOString().split('T')[0])
        .order('week_date', { ascending: true });

      if (weeksError) {
        console.error('Error fetching weeks:', weeksError);
        return [];
      }

      const weeklyStats = await Promise.all(
        (weeksData || []).map(async (week) => {
          const { data: orderWeeksData, error: orderWeeksError } = await supabase
            .from('order_weeks')
            .select(`
              order_week_id,
              order_id,
              lunes_desayuno_qty,
              lunes_colacion_am_qty,
              lunes_comida_qty,
              lunes_colacion_pm_qty,
              lunes_cena_qty,
              martes_desayuno_qty,
              martes_colacion_am_qty,
              martes_comida_qty,
              martes_colacion_pm_qty,
              martes_cena_qty,
              miercoles_desayuno_qty,
              miercoles_colacion_am_qty,
              miercoles_comida_qty,
              miercoles_colacion_pm_qty,
              miercoles_cena_qty,
              jueves_desayuno_qty,
              jueves_colacion_am_qty,
              jueves_comida_qty,
              jueves_colacion_pm_qty,
              jueves_cena_qty,
              viernes_desayuno_qty,
              viernes_colacion_am_qty,
              viernes_comida_qty,
              viernes_colacion_pm_qty,
              viernes_cena_qty,
              orders!inner(order_status)
            `)
            .eq('week_id', week.week_id)
            .in('orders.order_status', ['pending', 'processing', 'completed', 'delivered']);

          if (orderWeeksError) {
            console.error('Error fetching order weeks:', orderWeeksError);
            return {
              week_id: week.week_id,
              week_name: week.week_name,
              week_date: week.week_date,
              total_dishes: 0,
              total_orders: 0,
            };
          }

          const totalDishes = (orderWeeksData || []).reduce((sum, ow) => {
            return sum +
              (ow.lunes_desayuno_qty || 0) +
              (ow.lunes_colacion_am_qty || 0) +
              (ow.lunes_comida_qty || 0) +
              (ow.lunes_colacion_pm_qty || 0) +
              (ow.lunes_cena_qty || 0) +
              (ow.martes_desayuno_qty || 0) +
              (ow.martes_colacion_am_qty || 0) +
              (ow.martes_comida_qty || 0) +
              (ow.martes_colacion_pm_qty || 0) +
              (ow.martes_cena_qty || 0) +
              (ow.miercoles_desayuno_qty || 0) +
              (ow.miercoles_colacion_am_qty || 0) +
              (ow.miercoles_comida_qty || 0) +
              (ow.miercoles_colacion_pm_qty || 0) +
              (ow.miercoles_cena_qty || 0) +
              (ow.jueves_desayuno_qty || 0) +
              (ow.jueves_colacion_am_qty || 0) +
              (ow.jueves_comida_qty || 0) +
              (ow.jueves_colacion_pm_qty || 0) +
              (ow.jueves_cena_qty || 0) +
              (ow.viernes_desayuno_qty || 0) +
              (ow.viernes_colacion_am_qty || 0) +
              (ow.viernes_comida_qty || 0) +
              (ow.viernes_colacion_pm_qty || 0) +
              (ow.viernes_cena_qty || 0);
          }, 0);

          return {
            week_id: week.week_id,
            week_name: week.week_name,
            week_date: week.week_date,
            total_dishes: totalDishes,
            total_orders: orderWeeksData?.length || 0,
          };
        })
      );

      return weeklyStats.sort((a, b) =>
        new Date(a.week_date).getTime() - new Date(b.week_date).getTime()
      );
    } catch (error) {
      console.error('Error in fallback weekly dishes report:', error);
      return [];
    }
  }
}

export const kitchenAnalyticsService = new KitchenAnalyticsService();
