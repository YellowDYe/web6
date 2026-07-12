import { supabase } from '../config/supabase';
import { DeliveryOrder } from '../types/delivery';
import { DeliveryDriver } from '../types/deliveryDriver';

export interface TrackingOrderStatus {
  id: string;
  order_number: string;
  status: 'pending' | 'assigned' | 'picked_up' | 'in_progress' | 'delivered' | 'failed' | 'cancelled';
  driver_id: string | null;
  route_id: string | null;
  driver: { id: string; name: string } | null;
  route: { id: string; name: string; color: string } | null;
}

export interface TrackingRoute {
  id: string;
  name: string;
  date: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  color: string;
  driver_id: string | null;
  driver: { id: string; name: string } | null;
  orders: Array<{
    id: string;
    customer_name: string;
    address: string;
    status: string;
    sequence_position: number;
  }>;
}

export interface SyncRouteResult {
  synced: number;
  failed: number;
  skipped: number;
  errors: string[];
}

class DeliveryTrackingRoutesService {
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

  async getOrdersFromTrackingApp(date: string): Promise<TrackingOrderStatus[]> {
    const response = await this.makeApiRequest(`/orders?date=${date}`, 'GET');
    return response?.data || response || [];
  }

  async getTrackingOrderStatusMap(date: string): Promise<Map<string, TrackingOrderStatus>> {
    try {
      const orders = await this.getOrdersFromTrackingApp(date);
      const map = new Map<string, TrackingOrderStatus>();

      for (const order of orders) {
        if (order.order_number) {
          map.set(order.order_number, order);
        }
      }

      return map;
    } catch {
      return new Map();
    }
  }

  async getRoutesFromTrackingApp(date: string): Promise<TrackingRoute[]> {
    const response = await this.makeApiRequest(`/routes?date=${date}`, 'GET');
    return response?.data || response || [];
  }

  async createRoute(
    name: string,
    date: string,
    driverId: string | null,
    color: string,
    orderIds: string[]
  ): Promise<any> {
    const payload: any = { name, date, color };
    if (driverId) payload.driver_id = driverId;
    if (orderIds.length > 0) payload.order_ids = orderIds;

    return await this.makeApiRequest('/routes', 'POST', payload);
  }

  async updateRoute(
    routeId: string,
    data: {
      name?: string;
      status?: string;
      driver_id?: string | null;
      order_ids?: string[];
    }
  ): Promise<any> {
    return await this.makeApiRequest(`/routes/${routeId}`, 'PUT', data);
  }

  async updateOrderInTrackingApp(
    trackingOrderId: string,
    data: { status?: string; driver_id?: string | null; notes?: string }
  ): Promise<any> {
    return await this.makeApiRequest(`/orders/${trackingOrderId}`, 'PUT', data);
  }

  async syncRoutesToTrackingApp(
    ordersByDriver: { [driverId: string]: DeliveryOrder[]; unassigned: DeliveryOrder[] },
    availableDrivers: DeliveryDriver[],
    date: string,
    trackingStatusMap: Map<string, TrackingOrderStatus>
  ): Promise<SyncRouteResult> {
    const result: SyncRouteResult = { synced: 0, failed: 0, skipped: 0, errors: [] };

    const existingRoutes = await this.getRoutesFromTrackingApp(date);
    const routesByDriverId = new Map<string, TrackingRoute>();
    for (const route of existingRoutes) {
      if (route.driver?.id) {
        routesByDriverId.set(route.driver.id, route);
      }
    }

    const routeColors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336', '#00BCD4', '#795548', '#607D8B'];
    let colorIndex = 0;

    for (const [driverId, orders] of Object.entries(ordersByDriver)) {
      if (driverId === 'unassigned' || orders.length === 0) continue;

      const driver = availableDrivers.find(d => d.driver_id === driverId);
      if (!driver) continue;

      const trackingDriverId = driver.tracking_driver_id;

      const trackingOrderIds = orders
        .map(o => {
          const trackingOrder = trackingStatusMap.get(o.order_id);
          return trackingOrder?.id || null;
        })
        .filter((id): id is string => id !== null);

      if (trackingOrderIds.length === 0) {
        result.skipped++;
        continue;
      }

      try {
        const existingRoute = trackingDriverId ? routesByDriverId.get(trackingDriverId) : null;

        if (existingRoute) {
          await this.updateRoute(existingRoute.id, {
            order_ids: trackingOrderIds,
            driver_id: trackingDriverId || undefined,
          });
        } else {
          const color = routeColors[colorIndex % routeColors.length];
          colorIndex++;
          await this.createRoute(
            `Ruta ${driver.driver_name}`,
            date,
            trackingDriverId || null,
            color,
            trackingOrderIds
          );
        }

        result.synced++;
      } catch (err: any) {
        result.failed++;
        result.errors.push(`${driver.driver_name}: ${err.message}`);
      }

      await new Promise(resolve => setTimeout(resolve, 300));
    }

    return result;
  }

  async syncSingleOrderAssignment(
    order: DeliveryOrder,
    driver: DeliveryDriver | null,
    trackingStatusMap: Map<string, TrackingOrderStatus>
  ): Promise<boolean> {
    const trackingOrder = trackingStatusMap.get(order.order_id);
    if (!trackingOrder) return false;

    try {
      const updateData: any = {};
      if (driver?.tracking_driver_id) {
        updateData.driver_id = driver.tracking_driver_id;
        updateData.status = 'assigned';
      } else {
        updateData.driver_id = null;
        updateData.status = 'pending';
      }

      await this.updateOrderInTrackingApp(trackingOrder.id, updateData);
      return true;
    } catch {
      return false;
    }
  }
}

export const deliveryTrackingRoutesService = new DeliveryTrackingRoutesService();
