import { supabase } from '../config/supabase';
import { DeliveryDriver } from '../types/deliveryDriver';
import { getCurrentMexicoTimestamp } from '../utils/timezone';

export interface TrackingAppDriver {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicle_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

class DeliveryTrackingDriverService {
  private async makeApiRequest(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    body?: any
  ): Promise<any> {
    const { data, error } = await supabase.functions.invoke('delivery-tracking-proxy', {
      body: {
        action: 'proxy-request',
        endpoint,
        method,
        payload: body,
      },
    });

    if (error) {
      throw new Error(error.message || 'Error al comunicarse con Hola Entregas');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      throw new Error(data.error);
    }

    return data.data;
  }

  async isConfigured(): Promise<boolean> {
    const { data, error } = await supabase
      .from('delivery_tracking_config')
      .select('api_key, app_url')
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) return false;
    return !!(data.api_key && data.app_url);
  }

  async getDriversFromTrackingApp(): Promise<TrackingAppDriver[]> {
    const response = await this.makeApiRequest('/drivers?status=active', 'GET');
    return response?.data || response || [];
  }

  async getDriverByIdFromTrackingApp(driverId: string): Promise<TrackingAppDriver | null> {
    try {
      const response = await this.makeApiRequest(`/drivers/${driverId}`, 'GET');
      return response?.data || response || null;
    } catch {
      return null;
    }
  }

  async importDriverFromTrackingApp(trackingDriver: TrackingAppDriver): Promise<DeliveryDriver> {
    const existing = await supabase
      .from('delivery_drivers')
      .select('*')
      .eq('tracking_driver_id', trackingDriver.id)
      .maybeSingle();

    if (existing.data) {
      return existing.data;
    }

    const driver_id = await this.generateNextDriverId();
    const now = getCurrentMexicoTimestamp();

    const { data, error } = await supabase
      .from('delivery_drivers')
      .insert([{
        driver_id,
        driver_name: trackingDriver.name,
        driver_phone: trackingDriver.phone || '',
        driver_email: trackingDriver.email || '',
        is_active: trackingDriver.status === 'active',
        tracking_driver_id: trackingDriver.id,
        shipday_synced_at: now
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Error importando repartidor: ${error.message}`);
    }

    return data;
  }

  async linkLocalDriverToTrackingApp(localDriverId: string, trackingDriverId: string): Promise<DeliveryDriver> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .update({ tracking_driver_id: trackingDriverId })
      .eq('id', localDriverId)
      .select()
      .single();

    if (error) {
      throw new Error(`Error vinculando repartidor: ${error.message}`);
    }

    return data;
  }

  async unlinkLocalDriverFromTrackingApp(localDriverId: string): Promise<DeliveryDriver> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .update({ tracking_driver_id: null })
      .eq('id', localDriverId)
      .select()
      .single();

    if (error) {
      throw new Error(`Error desvinculando repartidor: ${error.message}`);
    }

    return data;
  }

  async getLocalDrivers(): Promise<DeliveryDriver[]> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Error cargando repartidores: ${error.message}`);
    }

    return data || [];
  }

  async getLinkedLocalDrivers(): Promise<DeliveryDriver[]> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .select('*')
      .not('tracking_driver_id', 'is', null)
      .eq('is_active', true)
      .order('driver_name', { ascending: true });

    if (error) {
      throw new Error(`Error cargando repartidores vinculados: ${error.message}`);
    }

    return data || [];
  }

  private async generateNextDriverId(): Promise<string> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .select('driver_id');

    if (error || !data || data.length === 0) {
      return 'DD1';
    }

    const numericParts = data
      .map(item => parseInt(item.driver_id.replace('DD', '')))
      .filter(num => !isNaN(num));

    const maxNumber = numericParts.length > 0 ? Math.max(...numericParts) : 0;
    return `DD${maxNumber + 1}`;
  }
}

export const deliveryTrackingDriverService = new DeliveryTrackingDriverService();
