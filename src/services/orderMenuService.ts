import { supabase } from '../config/supabase';
import { OrderMenu, CreateOrderMenuData, OrderMenuItem } from '../types/orderMenu';

/**
 * @deprecated COMPLETELY DEPRECATED - DO NOT USE
 * The order_menu table has been removed from the database.
 * This service is non-functional and exists only to prevent import errors.
 *
 * All functionality has been migrated to:
 * - orderService.createOrderWeek() with quantities parameter
 * - orderService.getOrderWithDetails() and unpivot with orderWeeksTransformer
 *
 * The order_menu table no longer exists in the database schema.
 */
export class OrderMenuService {
  // Generate next unique order menu ID atomically
  private async _generateNextOrderMenuId(): Promise<string> {
    // Generate globally unique ID using UUID
    const uuid = crypto.randomUUID();
    return `OM-${uuid}`;
  }

  // Create new order menu item
  async createOrderMenuItem(itemData: CreateOrderMenuData): Promise<OrderMenu> {
    throw new Error('⛔ order_menu table has been removed. Use orderService.createOrderWeek() with quantities instead.');
  }

  // Get order menu items for a specific order week
  async getOrderMenuItems(orderWeekId: string): Promise<OrderMenuItem[]> {
    throw new Error('⛔ order_menu table has been removed. Use orderService.getOrderWithDetails() and unpivot quantities instead.');
  }

  // Delete order menu item
  async deleteOrderMenuItem(id: string): Promise<void> {
    throw new Error('⛔ order_menu table has been removed. Use orderService.updateOrderWeek() to modify quantities instead.');
  }

  // Update order menu item quantity
  async updateOrderMenuItemQuantity(id: string, quantity: number): Promise<OrderMenu> {
    throw new Error('⛔ order_menu table has been removed. Use orderService.updateOrderWeek() to modify quantities instead.');
  }
}

export const orderMenuService = new OrderMenuService();