import { supabase } from '../config/supabase';
import { DeliveryZone, CreateDeliveryZoneData, UpdateDeliveryZoneData } from '../types/deliveryZone';

export class DeliveryZoneService {
  // Generate next delivery zone ID (DZ1, DZ2, DZ3...)
  private async generateNextZoneId(): Promise<string> {
    const { data, error } = await supabase
      .from('delivery_zones')
      .select('delivery_zone_id');

    if (error) {
      console.error('Error fetching last delivery zone ID:', error);
      return `DZ${Math.floor(Math.random() * 100000000)}`;
    }

    if (!data || data.length === 0) {
      return 'DZ1';
    }

    // Parse all numeric parts and find the maximum
    const numericParts = data
      .map(item => parseInt(item.delivery_zone_id.replace('DZ', '')))
      .filter(num => !isNaN(num));
    
    const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
    return `DZ${maxNumber + 1}`;
  }

  // Create new delivery zone
  async createZone(zoneData: CreateDeliveryZoneData): Promise<DeliveryZone> {
    const delivery_zone_id = await this.generateNextZoneId();

    const { data, error } = await supabase
      .from('delivery_zones')
      .insert([
        {
          delivery_zone_id,
          ...zoneData
        }
      ])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating delivery zone: ${error.message}`);
    }

    return data;
  }

  // Get all delivery zones
  async getZones(): Promise<DeliveryZone[]> {
    const { data, error } = await supabase
      .from('delivery_zones')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Error fetching delivery zones: ${error.message}`);
    }

    return data || [];
  }

  // Get single delivery zone by ID
  async getZoneById(id: string): Promise<DeliveryZone | null> {
    const { data, error } = await supabase
      .from('delivery_zones')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Not found
      }
      throw new Error(`Error fetching delivery zone: ${error.message}`);
    }

    return data;
  }

  // Update delivery zone
  async updateZone(id: string, updateData: UpdateDeliveryZoneData): Promise<DeliveryZone> {
    const { data, error } = await supabase
      .from('delivery_zones')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating delivery zone: ${error.message}`);
    }

    return data;
  }

  // Delete delivery zone
  async deleteZone(id: string): Promise<void> {
    const { error } = await supabase
      .from('delivery_zones')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Error deleting delivery zone: ${error.message}`);
    }
  }
}

export const deliveryZoneService = new DeliveryZoneService();