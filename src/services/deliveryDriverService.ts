import { supabase } from '../config/supabase';
import { DeliveryDriver, CreateDeliveryDriverData, UpdateDeliveryDriverData } from '../types/deliveryDriver';
import { ShipdayCarrier } from '../types/shipday';
import { shipdayService } from './shipdayService';
import { getCurrentMexicoTimestamp } from '../utils/timezone';

export class DeliveryDriverService {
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

  async createCarrierAndDriver(driverData: CreateDeliveryDriverData): Promise<{ driver: DeliveryDriver; shipday_password?: string }> {
    const isConfigured = await shipdayService.isConfigured();
    if (!isConfigured) {
      throw new Error('Shipday no está configurado. Configura la API de Shipday primero.');
    }

    const result = await shipdayService.createCarrier({
      name: driverData.driver_name,
      email: driverData.driver_email,
      phoneNumber: driverData.driver_phone
    });

    if (!result.success || !result.carrierId) {
      throw new Error(result.errorMessage || 'Error al crear el carrier en Shipday');
    }

    const driver_id = await this.generateNextDriverId();
    const now = getCurrentMexicoTimestamp();

    const { data, error } = await supabase
      .from('delivery_drivers')
      .insert([{
        driver_id,
        driver_name: driverData.driver_name,
        driver_phone: driverData.driver_phone,
        driver_email: driverData.driver_email,
        is_active: driverData.is_active ?? true,
        shipday_carrier_id: result.carrierId,
        shipday_synced_at: now
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Error guardando repartidor en base de datos: ${error.message}`);
    }

    return { driver: data, shipday_password: (result as any).password };
  }

  async editCarrierAndDriver(id: string, updateData: UpdateDeliveryDriverData): Promise<DeliveryDriver> {
    const driver = await this.getDriverById(id);
    if (!driver) {
      throw new Error('Repartidor no encontrado');
    }

    const isConfigured = await shipdayService.isConfigured();
    if (!isConfigured) {
      throw new Error('Shipday no está configurado');
    }

    if (driver.shipday_carrier_id) {
      await shipdayService.deleteCarrier(driver.shipday_carrier_id);
    }

    const newName = updateData.driver_name ?? driver.driver_name;
    const newEmail = updateData.driver_email ?? driver.driver_email;
    const newPhone = updateData.driver_phone ?? driver.driver_phone;

    const result = await shipdayService.createCarrier({
      name: newName,
      email: newEmail,
      phoneNumber: newPhone
    });

    if (!result.success || !result.carrierId) {
      throw new Error(result.errorMessage || 'Error al recrear el carrier en Shipday');
    }

    const now = getCurrentMexicoTimestamp();
    const { data, error } = await supabase
      .from('delivery_drivers')
      .update({
        ...updateData,
        shipday_carrier_id: result.carrierId,
        shipday_synced_at: now
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error actualizando repartidor: ${error.message}`);
    }

    return data;
  }

  async getDrivers(): Promise<DeliveryDriver[]> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Error fetching delivery drivers: ${error.message}`);
    }

    return data || [];
  }

  async getDriverById(id: string): Promise<DeliveryDriver | null> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Error fetching delivery driver: ${error.message}`);
    }

    return data;
  }

  async deleteCarrierAndDriver(id: string): Promise<void> {
    const driver = await this.getDriverById(id);
    if (!driver) {
      throw new Error('Repartidor no encontrado');
    }

    if (driver.shipday_carrier_id) {
      const isConfigured = await shipdayService.isConfigured();
      if (isConfigured) {
        const result = await shipdayService.deleteCarrier(driver.shipday_carrier_id);
        if (!result.success) {
          throw new Error(result.errorMessage || 'Error al eliminar el carrier en Shipday');
        }
      }
    }

    const { error } = await supabase
      .from('delivery_drivers')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Error eliminando repartidor: ${error.message}`);
    }
  }

  async updateCarrierNumber(id: string, carrier_number: number | null): Promise<DeliveryDriver> {
    const { data, error } = await supabase
      .from('delivery_drivers')
      .update({ carrier_number })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error actualizando número de repartidor: ${error.message}`);
    }

    return data;
  }

  async importCarrierFromShipday(carrier: ShipdayCarrier): Promise<DeliveryDriver> {
    const existing = await supabase
      .from('delivery_drivers')
      .select('*')
      .eq('shipday_carrier_id', carrier.id)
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
        driver_name: carrier.name,
        driver_phone: carrier.phoneNumber || '',
        driver_email: carrier.email || '',
        is_active: carrier.isActive,
        shipday_carrier_id: carrier.id,
        shipday_synced_at: now
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Error importando carrier: ${error.message}`);
    }

    return data;
  }
}

export const deliveryDriverService = new DeliveryDriverService();
