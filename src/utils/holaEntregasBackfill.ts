import { supabase } from '../config/supabase';
import { deliveryTrackingService } from '../services/deliveryTrackingService';
import { DeliveryOrder } from '../types/delivery';

interface MissingSubmission {
  order_id: string;
  week_id: string;
  delivery_date: string;
  family_member_id: string | null;
}

async function fetchDeliveryOrderData(orderId: string): Promise<DeliveryOrder | null> {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      order_id,
      order_customer_name,
      order_customer_email,
      customers (
        customer_phone,
        country_code,
        customer_street,
        customer_street_number,
        customer_interior_number,
        customer_colonia,
        customer_delegacion,
        customer_postal_code,
        customer_delivery_instructions
      )
    `)
    .eq('order_id', orderId)
    .maybeSingle();

  if (error || !data) return null;

  const customer = data.customers as any;
  const countryCode = (customer?.country_code || '52').replace('+', '');
  const rawPhone = customer?.customer_phone || '';
  const formattedPhone = rawPhone ? `${countryCode}${rawPhone.replace(/\D/g, '')}` : '';

  return {
    id: orderId,
    order_id: data.order_id,
    order_date: '',
    customer_id: '',
    order_customer_name: data.order_customer_name,
    order_customer_email: data.order_customer_email || '',
    customer_phone: formattedPhone,
    customer_street: customer?.customer_street || '',
    customer_street_number: customer?.customer_street_number || '',
    customer_interior_number: customer?.customer_interior_number || '',
    customer_colonia: customer?.customer_colonia || '',
    customer_delegacion: customer?.customer_delegacion || '',
    customer_postal_code: customer?.customer_postal_code || '',
    customer_delivery_instructions: customer?.customer_delivery_instructions || '',
    order_total_price: 0,
    order_status: 'pending' as const,
    weeks_count: 0,
    delivery_date: null,
    driver_id: null,
    driver_name: null,
    created_at: '',
    route_sequence: null,
  };
}

export async function backfillMissingSubmissions(): Promise<{ submitted: number; failed: number; errors: string[] }> {
  const configured = await deliveryTrackingService.isConfigured();
  if (!configured) {
    return { submitted: 0, failed: 0, errors: [] };
  }

  const today = new Date().toISOString().split('T')[0];

  const { data: missing, error } = await supabase.rpc('get_missing_he_submissions', { min_date: today });

  if (error || !missing || missing.length === 0) {
    if (error) console.error('[Backfill] Error fetching missing submissions:', error);
    return { submitted: 0, failed: 0, errors: [] };
  }

  const results = { submitted: 0, failed: 0, errors: [] as string[] };
  const orderCache = new Map<string, DeliveryOrder | null>();

  for (const row of missing as MissingSubmission[]) {
    if (!orderCache.has(row.order_id)) {
      orderCache.set(row.order_id, await fetchDeliveryOrderData(row.order_id));
    }

    const deliveryOrder = orderCache.get(row.order_id);
    if (!deliveryOrder) {
      results.failed++;
      results.errors.push(`${row.order_id}: No se pudo obtener datos del pedido`);
      continue;
    }

    const deliveryOrderId = deliveryTrackingService.generateDeliveryOrderId(
      row.order_id,
      row.week_id,
      row.family_member_id
    );

    const result = await deliveryTrackingService.submitOrder(deliveryOrder, row.delivery_date, deliveryOrderId);

    if (result.success) {
      results.submitted++;
    } else {
      results.failed++;
      results.errors.push(`${row.order_id}_${row.week_id}: ${result.error_message}`);
    }

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  if (results.submitted > 0 || results.failed > 0) {
    console.log(`[Backfill] Completed: ${results.submitted} submitted, ${results.failed} failed`);
  }

  return results;
}
