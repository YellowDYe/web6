export interface DeliveryDriver {
  id: string;
  driver_id: string;
  driver_name: string;
  driver_phone: string;
  driver_email: string;
  is_active: boolean;
  shipday_carrier_id: number | null;
  shipday_synced_at: string | null;
  carrier_number: number | null;
  tracking_driver_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDeliveryDriverData {
  driver_name: string;
  driver_phone: string;
  driver_email: string;
  is_active?: boolean;
}

export interface UpdateDeliveryDriverData {
  driver_name?: string;
  driver_phone?: string;
  driver_email?: string;
  is_active?: boolean;
  shipday_carrier_id?: number | null;
  shipday_synced_at?: string | null;
  carrier_number?: number | null;
  tracking_driver_id?: string | null;
}