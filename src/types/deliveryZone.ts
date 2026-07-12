export interface DeliveryZone {
  id: string;
  delivery_zone_id: string;
  postal_code: string;
  neighborhood: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDeliveryZoneData {
  postal_code: string;
  neighborhood: string;
}

export interface UpdateDeliveryZoneData {
  postal_code?: string;
  neighborhood?: string;
}