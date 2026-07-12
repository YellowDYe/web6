import { supabase } from '../config/supabase';
import { DeliveryOrder } from '../types/delivery';
import { getCurrentMexicoTimestamp } from '../utils/timezone';

export interface DeliveryTrackingSubmission {
  id: string;
  order_id: string;
  delivery_date: string;
  delivery_order_id: string | null;
  tracking_order_id: string | null;
  submission_status: 'pending' | 'success' | 'failed';
  api_response: any;
  error_message: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

export interface SubmissionResult {
  success: boolean;
  order_id: string;
  delivery_order_id?: string;
  tracking_order_id?: string;
  error_message?: string;
}

export interface BatchSubmissionResult {
  total_orders: number;
  successful_submissions: number;
  failed_submissions: number;
  results: SubmissionResult[];
}

class DeliveryTrackingService {
  private normalizeDateString(dateString: string): string {
    return dateString.split('T')[0];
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
      throw new Error(error.message || 'Error al comunicarse con Delivery Tracking');
    }

    if (!data) {
      throw new Error('No se recibió respuesta del servidor');
    }

    if (data.error) {
      const details = data.data ? JSON.stringify(data.data) : '';
      console.error('[DeliveryTracking] API Error:', data.error, details);
      throw new Error(data.error);
    }

    return data.data;
  }

  private validateOrderForSubmission(order: DeliveryOrder): string | null {
    if (!order.order_id) return 'order_number es requerido';
    if (!order.order_customer_name) return 'customer_name es requerido';
    if (!order.customer_phone) return 'customer_phone es requerido';
    if (!order.order_customer_email) return 'customer_email es requerido';
    if (!order.customer_street && !order.customer_colonia) return 'address es requerido';
    return null;
  }

  private transformOrderToPayload(order: DeliveryOrder, deliveryDate: string, deliveryOrderId?: string): any {
    const addressParts = [
      order.customer_street,
      order.customer_street_number,
      order.customer_colonia,
      order.customer_delegacion,
      order.customer_postal_code,
    ].filter(Boolean);

    const payload: any = {
      order_number: order.order_id,
      customer_name: order.order_customer_name,
      customer_phone: order.customer_phone,
      customer_email: order.order_customer_email,
      address: addressParts.join(', '),
      interior_number: order.customer_interior_number || undefined,
      scheduled_date: deliveryDate,
      package_count: 1,
      notes: order.customer_delivery_instructions || '',
    };

    if (deliveryOrderId) {
      payload.delivery_order_id = deliveryOrderId;
    }

    return payload;
  }

  generateDeliveryOrderId(orderId: string, weekId: string, familyMemberId?: string | null): string {
    if (familyMemberId) {
      return `${orderId}_${weekId}_${familyMemberId}`;
    }
    return `${orderId}_${weekId}`;
  }

  async submitOrder(order: DeliveryOrder, deliveryDate: string, deliveryOrderId?: string): Promise<SubmissionResult> {
    try {
      const validationError = this.validateOrderForSubmission(order);
      if (validationError) {
        throw new Error(`Validación fallida: ${validationError}`);
      }

      const payload = this.transformOrderToPayload(order, deliveryDate, deliveryOrderId);
      const response = await this.makeApiRequest('/orders', 'POST', payload);

      const trackingOrderId = response?.data?.id || response?.id || null;

      if (deliveryOrderId) {
        await this.upsertSubmissionRecord({
          order_id: order.order_id,
          delivery_date: deliveryDate,
          delivery_order_id: deliveryOrderId,
          tracking_order_id: trackingOrderId ? String(trackingOrderId) : null,
          submission_status: 'success',
          api_response: response,
          error_message: null,
          submitted_at: getCurrentMexicoTimestamp(),
        });
      } else {
        const { error: dbError } = await supabase
          .from('delivery_tracking_submissions')
          .insert({
            order_id: order.order_id,
            delivery_date: deliveryDate,
            tracking_order_id: trackingOrderId ? String(trackingOrderId) : null,
            submission_status: 'success',
            api_response: response,
            submitted_at: getCurrentMexicoTimestamp(),
          });

        if (dbError) {
          console.error('Error recording submission:', dbError);
        }
      }

      return {
        success: true,
        order_id: order.order_id,
        delivery_order_id: deliveryOrderId,
        tracking_order_id: trackingOrderId ? String(trackingOrderId) : undefined,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';

      if (deliveryOrderId) {
        await this.upsertSubmissionRecord({
          order_id: order.order_id,
          delivery_date: deliveryDate,
          delivery_order_id: deliveryOrderId,
          tracking_order_id: null,
          submission_status: 'failed',
          api_response: null,
          error_message: errorMessage,
          submitted_at: getCurrentMexicoTimestamp(),
        });
      } else {
        await supabase
          .from('delivery_tracking_submissions')
          .insert({
            order_id: order.order_id,
            delivery_date: deliveryDate,
            submission_status: 'failed',
            error_message: errorMessage,
            submitted_at: getCurrentMexicoTimestamp(),
          });
      }

      return {
        success: false,
        order_id: order.order_id,
        delivery_order_id: deliveryOrderId,
        error_message: errorMessage,
      };
    }
  }

  private async upsertSubmissionRecord(record: {
    order_id: string;
    delivery_date: string;
    delivery_order_id: string;
    tracking_order_id: string | null;
    submission_status: string;
    api_response: any;
    error_message: string | null;
    submitted_at: string;
  }): Promise<void> {
    const { data: existing } = await supabase
      .from('delivery_tracking_submissions')
      .select('id')
      .eq('delivery_order_id', record.delivery_order_id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('delivery_tracking_submissions')
        .update({
          delivery_date: record.delivery_date,
          tracking_order_id: record.tracking_order_id,
          submission_status: record.submission_status,
          api_response: record.api_response,
          error_message: record.error_message,
          submitted_at: record.submitted_at,
          updated_at: getCurrentMexicoTimestamp(),
        })
        .eq('id', existing.id);

      if (error) console.error('Error updating submission record:', error);
    } else {
      const { error } = await supabase
        .from('delivery_tracking_submissions')
        .insert({
          order_id: record.order_id,
          delivery_date: record.delivery_date,
          delivery_order_id: record.delivery_order_id,
          tracking_order_id: record.tracking_order_id,
          submission_status: record.submission_status,
          api_response: record.api_response,
          error_message: record.error_message,
          submitted_at: record.submitted_at,
        });

      if (error) console.error('Error inserting submission record:', error);
    }
  }

  async deleteOrderFromTracking(deliveryOrderId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: submission } = await supabase
        .from('delivery_tracking_submissions')
        .select('tracking_order_id')
        .eq('delivery_order_id', deliveryOrderId)
        .eq('submission_status', 'success')
        .maybeSingle();

      if (!submission?.tracking_order_id) {
        await supabase
          .from('delivery_tracking_submissions')
          .delete()
          .eq('delivery_order_id', deliveryOrderId);
        return { success: true };
      }

      await this.makeApiRequest(`/orders/${submission.tracking_order_id}`, 'DELETE');

      await supabase
        .from('delivery_tracking_submissions')
        .delete()
        .eq('delivery_order_id', deliveryOrderId);

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[DeliveryTracking] Error deleting ${deliveryOrderId}:`, errorMessage);
      return { success: false, error: errorMessage };
    }
  }

  async submitOrdersForDate(
    orders: DeliveryOrder[],
    selectedDate: string,
    options: { force?: boolean } = {}
  ): Promise<BatchSubmissionResult> {
    const results: SubmissionResult[] = [];
    const { force = false } = options;

    const normalizedDate = this.normalizeDateString(selectedDate);

    const orderIds = orders.map(o => o.order_id);
    const { data: weekRows } = await supabase
      .from('order_weeks')
      .select('order_id, week_id, family_member_id')
      .in('order_id', orderIds)
      .eq('delivery_date', normalizedDate);

    const weekMap = new Map<string, { weekId: string; familyMemberId: string | null }[]>();
    if (weekRows) {
      for (const row of weekRows) {
        const existing = weekMap.get(row.order_id) || [];
        existing.push({ weekId: row.week_id, familyMemberId: row.family_member_id || null });
        weekMap.set(row.order_id, existing);
      }
    }

    for (const order of orders) {
      const weekEntries = weekMap.get(order.order_id);

      if (!weekEntries || weekEntries.length === 0) {
        results.push({
          success: false,
          order_id: order.order_id,
          error_message: `No se encontró week_id para la fecha ${selectedDate}`,
        });
        continue;
      }

      for (const entry of weekEntries) {
        const deliveryOrderId = this.generateDeliveryOrderId(order.order_id, entry.weekId, entry.familyMemberId);

        if (!force) {
          const alreadySubmitted = await this.checkOrderAlreadySubmitted(order.order_id, selectedDate, deliveryOrderId);
          if (alreadySubmitted) {
            results.push({
              success: false,
              order_id: order.order_id,
              delivery_order_id: deliveryOrderId,
              error_message: `Pedido ya enviado (${deliveryOrderId})`,
            });
            continue;
          }
        }

        const result = await this.submitOrder(order, selectedDate, deliveryOrderId);
        results.push(result);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    return {
      total_orders: results.length,
      successful_submissions: results.filter(r => r.success).length,
      failed_submissions: results.filter(r => !r.success).length,
      results,
    };
  }

  async getSubmissionsForDate(deliveryDate: string): Promise<DeliveryTrackingSubmission[]> {
    const normalizedDate = this.normalizeDateString(deliveryDate);

    const { data, error } = await supabase
      .from('delivery_tracking_submissions')
      .select('*')
      .eq('delivery_date', normalizedDate)
      .order('submitted_at', { ascending: false });

    if (error) {
      throw new Error(`Error fetching submissions: ${error.message}`);
    }

    return data || [];
  }

  private async checkOrderAlreadySubmitted(orderId: string, deliveryDate: string, deliveryOrderId?: string): Promise<boolean> {
    const normalizedDate = this.normalizeDateString(deliveryDate);

    if (deliveryOrderId) {
      const { data, error } = await supabase
        .from('delivery_tracking_submissions')
        .select('id, submission_status')
        .eq('delivery_order_id', deliveryOrderId)
        .eq('submission_status', 'success')
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error checking submission:', error);
        return false;
      }
      return data !== null;
    }

    const { data, error } = await supabase
      .from('delivery_tracking_submissions')
      .select('id, submission_status')
      .eq('order_id', orderId)
      .eq('delivery_date', normalizedDate)
      .eq('submission_status', 'success')
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error checking submission:', error);
      return false;
    }

    return data !== null;
  }

  async resubmitOrders(
    orderIds: string[],
    orders: DeliveryOrder[],
    deliveryDate: string
  ): Promise<BatchSubmissionResult> {
    const ordersToSubmit = orders.filter(o => orderIds.includes(o.order_id));
    const normalizedDate = this.normalizeDateString(deliveryDate);
    const results: SubmissionResult[] = [];

    const { data: weekRows } = await supabase
      .from('order_weeks')
      .select('order_id, week_id, family_member_id')
      .in('order_id', orderIds)
      .eq('delivery_date', normalizedDate);

    const weekMap = new Map<string, { weekId: string; familyMemberId: string | null }[]>();
    if (weekRows) {
      for (const row of weekRows) {
        const existing = weekMap.get(row.order_id) || [];
        existing.push({ weekId: row.week_id, familyMemberId: row.family_member_id || null });
        weekMap.set(row.order_id, existing);
      }
    }

    for (const order of ordersToSubmit) {
      const weekEntries = weekMap.get(order.order_id);

      if (!weekEntries || weekEntries.length === 0) {
        results.push({
          success: false,
          order_id: order.order_id,
          error_message: `No se encontró week_id para la fecha ${deliveryDate}`,
        });
        continue;
      }

      for (const entry of weekEntries) {
        const deliveryOrderId = this.generateDeliveryOrderId(order.order_id, entry.weekId, entry.familyMemberId);
        const result = await this.submitOrder(order, deliveryDate, deliveryOrderId);
        results.push(result);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    return {
      total_orders: results.length,
      successful_submissions: results.filter(r => r.success).length,
      failed_submissions: results.filter(r => !r.success).length,
      results,
    };
  }

  async deleteSubmissionRecords(orderIds: string[], deliveryDate: string): Promise<number> {
    const normalizedDate = this.normalizeDateString(deliveryDate);

    const { data, error } = await supabase
      .from('delivery_tracking_submissions')
      .delete()
      .in('order_id', orderIds)
      .eq('delivery_date', normalizedDate)
      .select();

    if (error) {
      throw new Error(`Error deleting submissions: ${error.message}`);
    }

    return data?.length || 0;
  }

  async cleanupFailedSubmissions(deliveryDate: string): Promise<number> {
    const normalizedDate = this.normalizeDateString(deliveryDate);

    const { data, error } = await supabase
      .from('delivery_tracking_submissions')
      .delete()
      .eq('delivery_date', normalizedDate)
      .eq('submission_status', 'failed')
      .select();

    if (error) {
      throw new Error(`Error cleaning up failed submissions: ${error.message}`);
    }

    return data?.length || 0;
  }

  async forceDeleteAllRecords(orderIds: string[], deliveryDate: string): Promise<number> {
    const normalizedDate = this.normalizeDateString(deliveryDate);

    const { data, error } = await supabase
      .from('delivery_tracking_submissions')
      .delete()
      .in('order_id', orderIds)
      .eq('delivery_date', normalizedDate)
      .select();

    if (error) {
      throw new Error(`Error force deleting records: ${error.message}`);
    }

    return data?.length || 0;
  }
}

export const deliveryTrackingService = new DeliveryTrackingService();
