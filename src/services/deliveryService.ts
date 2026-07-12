import { supabase } from '../config/supabase';
import { DeliveryOrder, DeliveryDateRange, DeliveryRoute } from '../types/delivery';

export class DeliveryService {
  // Get orders by delivery date
  async getOrdersByDeliveryDate(deliveryDate: string): Promise<DeliveryOrder[]> {
    console.log('Querying orders for delivery date:', deliveryDate);
    
    // Query orders through order_weeks table since delivery_date is now stored there
    const { data, error } = await supabase
      .from('order_weeks')
      .select(`
        delivery_date,
        delivery_orders:orders!inner(
          *,
          order_customers:customers!inner(
            customer_phone,
            customer_street,
            customer_street_number,
            customer_interior_number,
            customer_colonia,
            customer_delegacion,
            customer_postal_code,
            customer_delivery_instructions
          ),
          delivery_drivers(
            driver_name
          )
        )
      `)
      .eq('delivery_date', deliveryDate)
      .not('delivery_date', 'is', null)
      .order('order_customer_name', { ascending: true, foreignTable: 'delivery_orders' });

    if (error) {
      throw new Error(`Error fetching delivery orders: ${error.message}`);
    }

    console.log('Found order weeks:', data?.length || 0);

    // Transform the data and group by order_id to avoid duplicates
    const orderMap = new Map<string, DeliveryOrder>();
    
    (data || []).forEach(item => {
      const order = item.delivery_orders;
      const customer = order.order_customers;
      const driver = order.delivery_drivers;
      
      if (!orderMap.has(order.order_id)) {
        orderMap.set(order.order_id, {
          ...order,
          customer_phone: customer?.customer_phone || '',
          customer_street: customer?.customer_street || '',
          customer_street_number: customer?.customer_street_number || '',
          customer_interior_number: customer?.customer_interior_number || '',
          customer_colonia: customer?.customer_colonia || '',
          customer_delegacion: customer?.customer_delegacion || '',
          customer_postal_code: customer?.customer_postal_code || '',
          customer_delivery_instructions: customer?.customer_delivery_instructions || '',
          delivery_date: item.delivery_date,
          driver_name: driver?.driver_name || null,
          route_sequence: null,
          weeks_count: 1,
          week_delivery_dates: [item.delivery_date]
        });
      } else {
        // Add to existing order's week count and delivery dates
        const existingOrder = orderMap.get(order.order_id)!;
        existingOrder.weeks_count += 1;
        if (item.delivery_date && !existingOrder.week_delivery_dates?.includes(item.delivery_date)) {
          existingOrder.week_delivery_dates?.push(item.delivery_date);
        }
      }
    });

    return Array.from(orderMap.values());
  }

  // Get orders by delivery date range
  async getOrdersByDeliveryDateRange(dateRange: DeliveryDateRange): Promise<DeliveryOrder[]> {
    // Query orders through order_weeks table since delivery_date is now stored there
    const { data, error } = await supabase
      .from('order_weeks')
      .select(`
        delivery_date,
        delivery_orders:orders!inner(
          *,
          order_customers:customers!inner(
            customer_phone,
            customer_street,
            customer_street_number,
            customer_interior_number,
            customer_colonia,
            customer_delegacion,
            customer_postal_code,
            customer_delivery_instructions
          ),
          delivery_drivers(
            driver_name
          )
        )
      `)
      .gte('delivery_date', dateRange.start_date)
      .lte('delivery_date', dateRange.end_date)
      .not('delivery_date', 'is', null)
      .order('delivery_date', { ascending: true })
      .order('order_customer_name', { ascending: true, foreignTable: 'delivery_orders' });

    if (error) {
      throw new Error(`Error fetching delivery orders: ${error.message}`);
    }

    // Transform the data and group by order_id to avoid duplicates
    const orderMap = new Map<string, DeliveryOrder>();
    
    (data || []).forEach(item => {
      const order = item.delivery_orders;
      const customer = order.order_customers;
      const driver = order.delivery_drivers;
      
      if (!orderMap.has(order.order_id)) {
        orderMap.set(order.order_id, {
          ...order,
          customer_phone: customer?.customer_phone || '',
          customer_street: customer?.customer_street || '',
          customer_street_number: customer?.customer_street_number || '',
          customer_interior_number: customer?.customer_interior_number || '',
          customer_colonia: customer?.customer_colonia || '',
          customer_delegacion: customer?.customer_delegacion || '',
          customer_postal_code: customer?.customer_postal_code || '',
          customer_delivery_instructions: customer?.customer_delivery_instructions || '',
          delivery_date: item.delivery_date,
          driver_name: driver?.driver_name || null,
          route_sequence: null,
          weeks_count: 1,
          week_delivery_dates: [item.delivery_date]
        });
      } else {
        // Add to existing order's week count and delivery dates
        const existingOrder = orderMap.get(order.order_id)!;
        existingOrder.weeks_count += 1;
        if (item.delivery_date && !existingOrder.week_delivery_dates?.includes(item.delivery_date)) {
          existingOrder.week_delivery_dates?.push(item.delivery_date);
        }
      }
    });

    return Array.from(orderMap.values());
  }

  // Assign driver to order
  async assignDriverToOrder(orderId: string, driverId: string | null): Promise<void> {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          driver_id: driverId,
          updated_at: new Date().toISOString()
        })
        .eq('order_id', orderId);

      if (error) {
        throw new Error(`Error assigning driver to order: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in assignDriverToOrder:', error);
      throw error;
    }
  }

  // Assign driver to multiple orders (bulk operation)
  async assignDriverToMultipleOrders(orderIds: string[], driverId: string | null): Promise<void> {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          driver_id: driverId,
          updated_at: new Date().toISOString()
        })
        .in('order_id', orderIds);

      if (error) {
        throw new Error(`Error assigning driver to orders: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in assignDriverToMultipleOrders:', error);
      throw error;
    }
  }

  // Update route sequence for a single order
  async updateOrderRouteSequence(orderId: string, driverId: string | null, deliveryDate: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          driver_id: driverId,
          updated_at: new Date().toISOString()
        })
        .eq('order_id', orderId);

      if (error) {
        throw new Error(`Error updating order route sequence: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in updateOrderRouteSequence:', error);
      throw error;
    }
  }

  // Update route sequences for multiple orders (bulk operation)
  // Writes route_sequence and delivery times to delivery_routes table
  // Only updates driver_id on the orders table
  async updateMultipleOrderRouteSequences(updates: Array<{
    orderId: string;
    driverId: string | null;
    sequence?: number | null;
    deliveryTimeStart?: string | null;
    deliveryTimeEnd?: string | null;
    deliveryDate?: string;
  }>): Promise<void> {
    try {
      const batchSize = 10;

      // 1. Update driver_id on orders table
      const driverBatches = [];
      for (let i = 0; i < updates.length; i += batchSize) {
        driverBatches.push(updates.slice(i, i + batchSize));
      }

      for (const batch of driverBatches) {
        const promises = batch.map(update =>
          supabase
            .from('orders')
            .update({
              driver_id: update.driverId,
              updated_at: new Date().toISOString(),
            })
            .eq('order_id', update.orderId)
        );
        const results = await Promise.all(promises);
        const errors = results.filter(r => r.error);
        if (errors.length > 0) {
          throw new Error(`Error updating driver assignments: ${errors[0].error?.message}`);
        }
      }

      // 2. Upsert route data into delivery_routes table
      const routeUpserts = updates
        .filter(u => u.deliveryDate)
        .map(u => ({
          order_id: u.orderId,
          driver_id: u.driverId,
          delivery_date: u.deliveryDate!,
          route_sequence: u.sequence ?? null,
          delivery_time_start: u.deliveryTimeStart ?? null,
          delivery_time_end: u.deliveryTimeEnd ?? null,
          updated_at: new Date().toISOString(),
        }));

      if (routeUpserts.length > 0) {
        const routeBatches = [];
        for (let i = 0; i < routeUpserts.length; i += batchSize) {
          routeBatches.push(routeUpserts.slice(i, i + batchSize));
        }

        for (const batch of routeBatches) {
          const { error } = await supabase
            .from('delivery_routes')
            .upsert(batch, { onConflict: 'order_id,delivery_date' });

          if (error) {
            throw new Error(`Error upserting delivery routes: ${error.message}`);
          }
        }
      }
    } catch (error) {
      console.error('Error in updateMultipleOrderRouteSequences:', error);
      throw error;
    }
  }

  // Load delivery route data for a specific date
  async getDeliveryRoutesForDate(deliveryDate: string): Promise<DeliveryRoute[]> {
    const { data, error } = await supabase
      .from('delivery_routes')
      .select('*')
      .eq('delivery_date', deliveryDate);

    if (error) {
      throw new Error(`Error fetching delivery routes: ${error.message}`);
    }
    return data || [];
  }

  // Get orders grouped by driver for route management
  async getOrdersByDriverForDate(deliveryDate: string): Promise<{
    [driverId: string]: DeliveryOrder[];
    unassigned: DeliveryOrder[];
  }> {
    try {
      console.log('Getting orders by driver for date:', deliveryDate);
      
      // Get all orders for the specified delivery date
      const orders = await this.getOrdersByDeliveryDate(deliveryDate);
      
      // Group orders by driver
      const groupedOrders: { [driverId: string]: DeliveryOrder[]; unassigned: DeliveryOrder[] } = {
        unassigned: []
      };
      
      orders.forEach(order => {
        if (order.driver_id && order.driver_name) {
          if (!groupedOrders[order.driver_id]) {
            groupedOrders[order.driver_id] = [];
          }
          groupedOrders[order.driver_id].push(order);
        } else {
          groupedOrders.unassigned.push(order);
        }
      });
      
      // Sort orders within each driver group by route_sequence
      Object.keys(groupedOrders).forEach(driverId => {
        groupedOrders[driverId].sort((a, b) => {
          // Orders with route_sequence come first, sorted by sequence
          if (a.route_sequence !== null && b.route_sequence !== null) {
            return a.route_sequence - b.route_sequence;
          }
          if (a.route_sequence !== null && b.route_sequence === null) {
            return -1;
          }
          if (a.route_sequence === null && b.route_sequence !== null) {
            return 1;
          }
          // Both null, sort by customer name
          return a.order_customer_name.localeCompare(b.order_customer_name);
        });
      });
      
      return groupedOrders;
    } catch (error) {
      console.error('Error getting orders by driver for date:', error);
      throw error;
    }
  }

  // Get delivery statistics for a date range
  async getDeliveryStats(dateRange: DeliveryDateRange): Promise<{
    total_orders: number;
    total_customers: number;
    total_revenue: number;
    orders_by_status: Record<string, number>;
  }> {
    // Query through order_weeks table to get accurate delivery statistics
    const { data, error } = await supabase
      .from('order_weeks')
      .select(`
        delivery_date,
        delivery_orders:orders!inner(
          order_status,
          order_total_price,
          customer_id
        )
      `)
      .gte('delivery_date', dateRange.start_date)
      .lte('delivery_date', dateRange.end_date)
      .not('delivery_date', 'is', null);

    if (error) {
      throw new Error(`Error fetching delivery stats: ${error.message}`);
    }

    // Extract unique orders to avoid counting the same order multiple times
    const uniqueOrders = new Map();
    (data || []).forEach(item => {
      const order = item.delivery_orders;
      if (!uniqueOrders.has(order.order_id)) {
        uniqueOrders.set(order.order_id, order);
      }
    });
    
    const orders = Array.from(uniqueOrders.values());
    const uniqueCustomers = new Set(orders.map(order => order.customer_id));
    const totalRevenue = orders.reduce((sum, order) => sum + (order.order_total_price || 0), 0);
    
    const ordersByStatus = orders.reduce((acc, order) => {
      acc[order.order_status] = (acc[order.order_status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total_orders: orders.length,
      total_customers: uniqueCustomers.size,
      total_revenue: totalRevenue,
      orders_by_status: ordersByStatus
    };
  }

  // Get delivery labels data for a specific date
  async getDeliveryLabelsForDate(deliveryDate: string): Promise<DeliveryLabelData[]> {
    try {
      console.log('Getting delivery labels for date:', deliveryDate);
      
      // Get all orders for the specified delivery date with customer, driver, and meal plan details
      const { data: orderWeeksData, error: orderWeeksError } = await supabase
        .from('order_weeks')
        .select(`
          *,
          meal_plans(
            meal_plans_id,
            meal_plans_name
          ),
          orders!inner(
            order_id,
            order_customer_name,
            order_status,
            order_notes,
            driver_id,
            customers!inner(
              customer_street,
              customer_street_number,
              customer_interior_number,
              customer_colonia,
              customer_delegacion,
              customer_postal_code,
              customer_phone,
              customer_delivery_instructions,
              customer_restrictions
            ),
            delivery_drivers(
              driver_name,
              carrier_number
            )
          )
        `)
        .eq('delivery_date', deliveryDate)
        .neq('orders.order_status', 'cancelled');

      // Fetch all ingredient names for customer restrictions
      const { data: ingredientsData, error: ingredientsError } = await supabase
        .from('ingredients')
        .select('ingredient_id, ingredient_name');

      if (ingredientsError) {
        console.warn('Error fetching ingredients for restrictions:', ingredientsError);
      }

      const ingredientNameMap = new Map<string, string>();
      (ingredientsData || []).forEach(ing => {
        ingredientNameMap.set(ing.ingredient_id, ing.ingredient_name);
      });

      if (orderWeeksError) {
        throw new Error(`Error fetching order weeks: ${orderWeeksError.message}`);
      }

      console.log('Found order weeks data:', orderWeeksData?.length || 0);

      if (!orderWeeksData || orderWeeksData.length === 0) {
        console.log('No order weeks found for date:', deliveryDate);
        return [];
      }

      // Get order menu items for all order weeks using granular queries
      const orderWeekIds = orderWeeksData.map(ow => ow.order_week_id);
      console.log('Order week IDs:', orderWeekIds);

      // Unpivot order_weeks (already have them with quantities from earlier query) to create allOrderMenuData array
      const allOrderMenuData: any[] = [];
      for (const orderWeek of orderWeeksData || []) {
        if (orderWeek.meal_plans && orderWeek.meal_plan_id) {
          const items = (await import('../utils/orderWeeksTransformer')).unpivotOrderWeek(
            orderWeek,
            {
              meal_plans_id: orderWeek.meal_plans.meal_plans_id,
              meal_plans_name: orderWeek.meal_plans.meal_plans_name,
              meal_plans_price: 0
            },
            ''
          );

          for (const item of items) {
            allOrderMenuData.push({
              order_week_id: orderWeek.order_week_id,
              meal_plans_id: item.meal_plans_id,
              meal_type: item.meal_type,
              day_of_week: item.day_of_week,
              quantity: item.quantity,
              meal_plans: { meal_plans_name: item.meal_plan_name }
            });
          }
        }
      }

      console.log('Total order menu data unpivoted:', allOrderMenuData.length);

      // Get week information to find menu plans
      const { data: weeksData, error: weeksError } = await supabase
        .from('weeks')
        .select(`
          week_id,
          weekly_menu,
          order_weeks(order_week_id)
        `)
        .in('order_weeks.order_week_id', orderWeekIds);

      if (weeksError) {
        throw new Error(`Error fetching weeks: ${weeksError.message}`);
      }

      console.log('Found weeks data:', weeksData?.length || 0);

      // Get menu recipes for weekly menus
      const weeklyMenuIds = Array.from(new Set(weeksData.map(w => w.weekly_menu).filter(Boolean)));
      console.log('Weekly menu IDs:', weeklyMenuIds);

      let weeklyMenuPlansData: any[] = [];
      if (weeklyMenuIds.length > 0) {
        const { data: menuRecipesData, error: menuRecipesError } = await supabase
          .from('menu_recipes')
          .select('*')
          .in('menu_id', weeklyMenuIds);

        if (menuRecipesError) {
          console.warn('Error fetching menu recipes:', menuRecipesError);
        } else {
          // Unpivot menu_recipes to create weeklyMenuPlansData array for compatibility
          for (const menuRecipe of menuRecipesData || []) {
            const assignments = (await import('../utils/menuRecipesTransformer')).unpivotMenuRecipe(menuRecipe);
            for (const assignment of assignments) {
              weeklyMenuPlansData.push({
                menu_id: menuRecipe.menu_id,
                meal_plan_id: assignment.meal_plan_id,
                day_of_week: assignment.day_of_week,
                meal_type: assignment.meal_type,
                recipe_id: assignment.recipe_id
              });
            }
          }
          console.log('Unpivoted menu recipes:', weeklyMenuPlansData.length);
        }
      }

      // Get all unique recipe IDs for fetching recipe names and ingredients
      const recipeIds = Array.from(new Set(weeklyMenuPlansData.map(plan => plan.recipe_id).filter(Boolean)));
      console.log('Recipe IDs:', recipeIds);

      const recipeNameLookup = new Map<string, string>();
      let recipeIngredientsData: any[] = [];
      if (recipeIds.length > 0) {
        const [recipesResult, ingredientsResult] = await Promise.all([
          supabase
            .from('recipes')
            .select('recipe_id, recipe_name')
            .in('recipe_id', recipeIds),
          supabase
            .from('recipe_ingredients')
            .select(`
              recipe_id,
              ingredient_id,
              ingredients!recipe_ingredients_ingredient_id_fkey(ingredient_name)
            `)
            .in('recipe_id', recipeIds)
        ]);

        if (recipesResult.error) {
          console.warn('Error fetching recipes:', recipesResult.error);
        } else {
          (recipesResult.data || []).forEach(r => {
            recipeNameLookup.set(r.recipe_id, r.recipe_name);
          });
          console.log('Found recipes:', recipeNameLookup.size);
        }

        if (ingredientsResult.error) {
          console.warn('Error fetching recipe ingredients:', ingredientsResult.error);
        } else {
          recipeIngredientsData = ingredientsResult.data || [];
          console.log('Found recipe ingredients:', recipeIngredientsData.length);
        }
      }

      // Create recipe lookup map
      const recipeLookup = new Map<string, string>();
      weeklyMenuPlansData.forEach(menuPlan => {
        const key = `${menuPlan.menu_id}-${menuPlan.meal_plan_id}-${menuPlan.day_of_week}-${menuPlan.meal_type}`;
        recipeLookup.set(key, recipeNameLookup.get(menuPlan.recipe_id) || 'Sin receta');
      });

      // Create recipe ingredients lookup map
      const recipeIngredientsLookup = new Map<string, any[]>();
      recipeIngredientsData.forEach(recipeIngredient => {
        if (!recipeIngredientsLookup.has(recipeIngredient.recipe_id)) {
          recipeIngredientsLookup.set(recipeIngredient.recipe_id, []);
        }
        recipeIngredientsLookup.get(recipeIngredient.recipe_id)!.push(recipeIngredient);
      });

      // Create week to menu mapping
      const weekToMenuMap = new Map<string, string>();
      weeksData.forEach(week => {
        if (week.weekly_menu) {
          weekToMenuMap.set(week.week_id, week.weekly_menu);
        }
      });

      // Group data by order AND family member - create separate labels per family member
      const labelMap = new Map<string, DeliveryLabelData>();

      orderWeeksData.forEach(orderWeek => {
        const order = orderWeek.orders;
        const customer = order.customers;
        const driver = order.delivery_drivers;
        const familyMemberId = orderWeek.family_member_id || 'main';

        // Create unique key for each order + family member combination
        const labelKey = `${order.order_id}__${familyMemberId}`;

        if (!labelMap.has(labelKey)) {
          // Get complete address
          const addressParts = [
            customer.customer_street,
            customer.customer_street_number,
            customer.customer_interior_number && `Int. ${customer.customer_interior_number}`,
            customer.customer_colonia,
            customer.customer_delegacion,
            customer.customer_postal_code
          ].filter(Boolean);

          // Get family member info and restrictions if applicable
          let familyMemberName: string | undefined;
          let restrictions: string[] = [];

          if (familyMemberId !== 'main' && familyMemberId) {
            // Extract family member name from customer columns
            const lastHyphen = familyMemberId.lastIndexOf('-');
            const slotNum = parseInt(familyMemberId.substring(lastHyphen + 1));
            familyMemberName = (customer as any)[`family_member_${slotNum}_name`] || undefined;
            const familyRestrictions = (customer as any)[`family_member_${slotNum}_restrictions`] || [];
            restrictions = familyRestrictions
              .map((restrictionId: string) => ingredientNameMap.get(restrictionId))
              .filter(Boolean) as string[];
          } else {
            // Main customer
            restrictions = (customer.customer_restrictions || [])
              .map((restrictionId: string) => ingredientNameMap.get(restrictionId))
              .filter(Boolean) as string[];
          }

          labelMap.set(labelKey, {
            order_id: order.order_id,
            customer_name: order.order_customer_name,
            customer_address: addressParts.join(', '),
            customer_phone: customer.customer_phone || '',
            delivery_driver_name: driver?.driver_name || null,
            delivery_driver_number: driver?.carrier_number ?? null,
            delivery_date: orderWeek.delivery_date,
            items_by_day: {},
            total_items: 0,
            delivery_instructions: customer.customer_delivery_instructions || undefined,
            order_notes: order.order_notes || undefined,
            customer_restriction_names: restrictions,
            family_member_id: familyMemberId === 'main' ? undefined : familyMemberId,
            family_member_name: familyMemberName
          });
        }
      });

      // Add menu items to each label (order + family member)
      allOrderMenuData.forEach(menuItem => {
        // Find the order week for this menu item
        const orderWeek = orderWeeksData.find(ow => ow.order_week_id === menuItem.order_week_id);
        if (!orderWeek) return;

        const familyMemberId = orderWeek.family_member_id || 'main';
        const labelKey = `${orderWeek.orders.order_id}__${familyMemberId}`;
        const orderData = labelMap.get(labelKey);
        if (!orderData) return;

        // Find the week and menu for recipe lookup
        const week = weeksData.find(w => 
          w.order_weeks.some((ow: any) => ow.order_week_id === menuItem.order_week_id)
        );
        
        let recipeName = 'Sin receta';
        if (week && week.weekly_menu) {
          const lookupKey = `${week.weekly_menu}-${menuItem.meal_plans_id}-${menuItem.day_of_week}-${menuItem.meal_type}`;
          recipeName = recipeLookup.get(lookupKey) || 'Sin receta';
        }

        // Find conflicting ingredients for this specific meal item
        // Use family member restrictions if applicable, otherwise use customer restrictions
        let conflictingIngredientNames: string[] = [];
        if (week && week.weekly_menu) {
          const lookupKey = `${week.weekly_menu}-${menuItem.meal_plans_id}-${menuItem.day_of_week}-${menuItem.meal_type}`;
          const recipeId = weeklyMenuPlansData.find(plan => {
            const planKey = `${plan.menu_id}-${plan.meal_plan_id}-${plan.day_of_week}-${plan.meal_type}`;
            return planKey === lookupKey;
          })?.recipe_id;

          if (recipeId) {
            const recipeIngredients = recipeIngredientsLookup.get(recipeId) || [];
            const customer = orderWeek.orders.customers;

            // Get appropriate restrictions (family member or main customer)
            let restrictions: string[] = [];
            if (familyMemberId !== 'main' && familyMemberId) {
              const lastHyphen = familyMemberId.lastIndexOf('-');
              const slotNum = parseInt(familyMemberId.substring(lastHyphen + 1));
              restrictions = (customer as any)[`family_member_${slotNum}_restrictions`] || [];
            } else {
              restrictions = customer.customer_restrictions || [];
            }

            recipeIngredients.forEach(recipeIngredient => {
              if (restrictions.includes(recipeIngredient.ingredient_id)) {
                conflictingIngredientNames.push(recipeIngredient.ingredients?.ingredient_name || recipeIngredient.ingredient_id);
              }
            });
          }
        }

        // Initialize day if not exists
        if (!orderData.items_by_day[menuItem.day_of_week]) {
          orderData.items_by_day[menuItem.day_of_week] = [];
        }

        // Add item to the day
        orderData.items_by_day[menuItem.day_of_week].push({
          meal_plan_name: menuItem.meal_plans?.meal_plans_name || 'Plan desconocido',
          recipe_name: recipeName,
          quantity: menuItem.quantity || 0,
          meal_type: menuItem.meal_type,
          conflicting_ingredient_names: conflictingIngredientNames
        });

        // Update total items count
        orderData.total_items += menuItem.quantity || 0;
      });

      // Convert map to array and sort by customer name, then by family member
      const labels = Array.from(labelMap.values()).sort((a, b) => {
        const nameCompare = a.customer_name.localeCompare(b.customer_name);
        if (nameCompare !== 0) return nameCompare;

        // Sort main customer first, then family members
        if (!a.family_member_id) return -1;
        if (!b.family_member_id) return 1;
        return (a.family_member_name || '').localeCompare(b.family_member_name || '');
      });

      console.log('Final labels array:', labels.length, 'labels (including family members)');
      return labels;
    } catch (error) {
      console.error('Error getting delivery labels for date:', error);
      throw error;
    }
  }
}

export const deliveryService = new DeliveryService();