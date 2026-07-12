export interface DeliveryOrder {
  id: string;
  order_id: string;
  order_date: string;
  delivery_date: string | null;
  customer_id: string;
  order_customer_name: string;
  order_customer_email: string;
  customer_phone: string;
  customer_street: string;
  customer_street_number: string;
  customer_interior_number: string;
  customer_colonia: string;
  customer_delegacion: string;
  customer_postal_code: string;
  customer_delivery_instructions: string;
  order_total_price: number;
  order_status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'delivered';
  weeks_count: number;
  week_delivery_dates?: string[];
  driver_id: string | null;
  driver_name: string | null;
  created_at: string;
  route_sequence: number | null;
}

export interface DeliveryRoute {
  id: string;
  order_id: string;
  driver_id: string | null;
  delivery_date: string;
  route_sequence: number | null;
  delivery_time_start: string | null;
  delivery_time_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryDateRange {
  start_date: string;
  end_date: string;
}

export type DateRangeOption = 'custom' | 'next_7_days' | 'next_month';

// Delivery Label Types
export interface LabelOrderItem {
  meal_plan_name: string;
  recipe_name: string;
  quantity: number;
  meal_type: string;
  conflicting_ingredient_names?: string[];
}

export interface DeliveryLabelData {
  order_id: string;
  customer_name: string;
  customer_address: string;
  customer_phone: string;
  delivery_driver_name: string | null;
  delivery_driver_number: number | null;
  delivery_date: string;
  items_by_day: {
    [dayOfWeek: string]: LabelOrderItem[];
  };
  total_items: number;
  delivery_instructions?: string;
  order_notes?: string;
  customer_restriction_names?: string[];
  family_member_id?: string | null;
  family_member_name?: string;
}