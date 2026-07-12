import { KitchenOrderData, KitchenReport, MealTypeReport, DayData, MealPlanData } from '../types/kitchenOrder';

export class KitchenOrderUtils {
  // Transform raw kitchen order data into structured report format
  static transformToReport(data: KitchenOrderData[]): KitchenReport {
    const report: KitchenReport = {
      breakfast: {},
      lunch: {},
      dinner: {},
      colacionesAM: {},
      colacionesPM: {}
    };

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    
    // Initialize empty structure
    days.forEach(day => {
      report.breakfast[day] = this.createEmptyDayData();
      report.lunch[day] = this.createEmptyDayData();
      report.dinner[day] = this.createEmptyDayData();
      report.colacionesAM[day] = this.createEmptyDayData();
      report.colacionesPM[day] = this.createEmptyDayData();
    });

    // Populate data
    data.forEach(item => {
      const mealTypeKey = this.getMealTypeKey(item.meal_type);
      const mealPlanKey = this.getMealPlanKey(item.meal_plan_name);
      
      if (mealTypeKey && mealPlanKey && report[mealTypeKey][item.day_of_week]) {
        const dayData = report[mealTypeKey][item.day_of_week];
        
        // Set recipe name and quantity for the specific meal plan
        dayData[mealPlanKey] = {
          recipe_name: item.recipe_name,
          quantity: item.total_quantity
        };
        
        // Recalculate total for the day
        dayData.total = dayData.balance.quantity + dayData.fitness.quantity + dayData.lowCarb.quantity;
      }
    });

    return report;
  }

  // Create empty day data structure
  private static createEmptyDayData(): DayData {
    return {
      balance: { recipe_name: '', quantity: 0 },
      fitness: { recipe_name: '', quantity: 0 },
      lowCarb: { recipe_name: '', quantity: 0 },
      total: 0
    };
  }

  // Map meal type to report key
  private static getMealTypeKey(mealType: string): keyof KitchenReport | null {
    switch (mealType) {
      case 'Desayuno':
        return 'breakfast';
      case 'Comida':
        return 'lunch';
      case 'Cena':
        return 'dinner';
      case 'Colación AM':
        return 'colacionesAM';
      case 'Colación PM':
        return 'colacionesPM';
      default:
        return null;
    }
  }

  // Map meal plan name to data key
  private static getMealPlanKey(mealPlanName: string): keyof Omit<DayData, 'total'> | null {
    switch (mealPlanName) {
      case 'Balance':
        return 'balance';
      case 'Fitness':
        return 'fitness';
      case 'Low Carb':
        return 'lowCarb';
      default:
        return null;
    }
  }

  // Calculate summary statistics for a report
  static calculateSummary(report: KitchenReport) {
    const summary = {
      totalRecipes: 0,
      totalQuantity: 0,
      mealTypeTotals: {
        breakfast: 0,
        lunch: 0,
        dinner: 0,
        colacionesAM: 0,
        colacionesPM: 0
      },
      mealPlanTotals: {
        balance: 0,
        fitness: 0,
        lowCarb: 0
      }
    };

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'colacionesAM', 'colacionesPM'] as const;
    const mealPlans = ['balance', 'fitness', 'lowCarb'] as const;

    mealTypes.forEach(mealType => {
      days.forEach(day => {
        const dayData = report[mealType][day];
        if (dayData) {
          summary.mealTypeTotals[mealType] += dayData.total;
          summary.totalQuantity += dayData.total;
          
          mealPlans.forEach(plan => {
            const planData = dayData[plan];
            if (planData?.recipe_name) {
              summary.totalRecipes++;
              summary.mealPlanTotals[plan] += planData.quantity;
            }
          });
        }
      });
    });

    return summary;
  }
}