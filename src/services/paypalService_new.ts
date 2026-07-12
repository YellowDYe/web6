import { paypalConfigService } from './paypalConfigService';
import {
  PayPalAuthResponse,
  PayPalInvoiceRequest,
  PayPalInvoiceResponse,
  PayPalSendInvoiceRequest,
  PayPalErrorResponse,
  PayPalInvoiceItem,
  PayPalBillingInfo
} from '../types/paypalConfig';
import { Invoice } from '../types/invoice';
import { OrderWithDetails } from '../types/order';

class PayPalService {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  private async getAccessToken(): Promise<string> {
    const now = Date.now();

    if (this.accessToken && now < this.tokenExpiry) {
      console.log('[PayPal Auth] Using cached access token');
      return this.accessToken;
    }

    console.log('[PayPal Auth] Requesting new access token...');

    try {
      const config = await paypalConfigService.getPayPalConfig();

      if (!config) {
        console.error('[PayPal Auth] No PayPal configuration found in database');
        throw new Error('Configuración de PayPal no encontrada. Configure las credenciales en Admin > Configuración.');
      }

      if (!config.client_id || config.client_id.trim() === '') {
        console.error('[PayPal Auth] Client ID is missing or empty');
        throw new Error('Client ID de PayPal no configurado. Configure las credenciales en Admin > Configuración.');
      }

      if (!config.client_secret || config.client_secret.trim() === '') {
        console.error('[PayPal Auth] Client Secret is missing or empty');
        throw new Error('Client Secret de PayPal no configurado. Configure las credenciales en Admin > Configuración.');
      }

      console.log('[PayPal Auth] Using environment:', config.environment);

      const baseUrl = paypalConfigService.getBaseUrl(config.environment);
      const credentials = btoa(`${config.client_id}:${config.client_secret}`);

      const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${credentials}`
        },
        body: 'grant_type=client_credentials'
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[PayPal Auth] Authentication failed with status:', response.status);
        console.error('[PayPal Auth] Error data:', errorData);

        if (response.status === 401) {
          throw new Error('Error de autenticación con PayPal. Las credenciales son inválidas.');
        } else if (response.status === 403) {
          throw new Error('Acceso denegado por PayPal. Verifique que su cuenta tenga permisos.');
        } else {
          throw new Error(`Error de autenticación con PayPal (${response.status})`);
        }
      }

      console.log('[PayPal Auth] Authentication successful');

      const data: PayPalAuthResponse = await response.json();

      this.accessToken = data.access_token;
      this.tokenExpiry = now + (data.expires_in * 1000) - 60000;

      console.log('[PayPal Auth] Access token cached');

      return this.accessToken;
    } catch (error: any) {
      console.error('[PayPal Auth] Error getting access token:', error);

      if (error.message && error.message.includes('Configuración de PayPal')) {
        throw error;
      }

      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Error de conexión con PayPal. Verifique su conexión a internet.');
      }

      throw new Error(`Error al obtener token de acceso de PayPal: ${error.message || 'Error desconocido'}`);
    }
  }

  private async makePayPalRequest<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    body?: any
  ): Promise<T> {
    const config = await paypalConfigService.getPayPalConfig();

    if (!config) {
      throw new Error('Configuración de PayPal no encontrada');
    }

    const baseUrl = paypalConfigService.getBaseUrl(config.environment);
    const accessToken = await this.getAccessToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      'Prefer': 'return=representation'
    };

    const requestOptions: RequestInit = {
      method,
      headers
    };

    if (body && (method === 'POST' || method === 'PUT')) {
      requestOptions.body = JSON.stringify(body);
    }

    try {
      console.log(`[PayPal Request] ${method} ${baseUrl}${endpoint}`);

      const response = await fetch(`${baseUrl}${endpoint}`, requestOptions);

      console.log(`[PayPal Response] HTTP Status: ${response.status}`);

      if (!response.ok) {
        const errorData: PayPalErrorResponse = await response.json().catch(() => ({
          name: 'Error',
          message: 'Error desconocido de PayPal'
        }));

        console.error('[PayPal API Error Response]', JSON.stringify(errorData, null, 2));

        if (response.status === 404) {
          throw new Error('El recurso especificado no existe en PayPal.');
        }

        const errorMessage = errorData.details && errorData.details.length > 0
          ? errorData.details.map(d => d.description).join(', ')
          : errorData.message;

        throw new Error(errorMessage);
      }

      if (method === 'DELETE' || response.status === 204) {
        return {} as T;
      }

      if (response.status === 201 && method === 'POST') {
        const responseData = await response.json();

        if (responseData.href && responseData.rel && !responseData.id) {
          const locationHeader = response.headers.get('Location');
          let invoiceId: string | null = null;
          
          if (locationHeader) {
            const match = locationHeader.match(/\/invoices\/(INV2-[A-Z0-9-]+)/);
            if (match) {
              invoiceId = match[1];
            }
          }
          
          if (!invoiceId && responseData.href) {
            const match = responseData.href.match(/\/invoices\/(INV2-[A-Z0-9-]+)/);
            if (match) {
              invoiceId = match[1];
            }
          }

          if (invoiceId) {
            console.log('[PayPal Response] Fetching full invoice details');
            return await this.makePayPalRequest<T>(`/v2/invoicing/invoices/${invoiceId}`, 'GET');
          } else {
            throw new Error('PayPal devolvió una respuesta incompleta');
          }
        }

        if (endpoint.includes('/invoicing/invoices') && !responseData.id) {
          throw new Error('La respuesta de PayPal no contiene el ID de la factura');
        }

        return responseData;
      }

      const responseData = await response.json();
      return responseData;
    } catch (error: any) {
      console.error('[PayPal Request] Error occurred:', error);

      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Error de conexión con PayPal.');
      }

      throw error;
    }
  }

  async createDraftInvoice(
    invoice: Invoice,
    order: OrderWithDetails,
    orderItems: any[]
  ): Promise<PayPalInvoiceResponse> {
    try {
      console.log('[PayPal Service] Creating PayPal invoice with NEW pricing logic');
      console.log('[PayPal Service] Order items:', orderItems.length);
      console.log('[PayPal Service] Invoice subtotal (before tax):', invoice.subtotal);
      console.log('[PayPal Service] Invoice tax:', invoice.tax_amount);
      console.log('[PayPal Service] Invoice total:', invoice.total_amount);
      console.log('[PayPal Service] Custom discount (applied after tax):', invoice.custom_discount_amount);

      const invoiceItems: PayPalInvoiceItem[] = this.buildInvoiceItems(orderItems, invoice);

      if (invoiceItems.length === 0) {
        throw new Error('No se pudieron generar artículos de factura de PayPal.');
      }

      const nameParts = invoice.customer_name.split(' ');
      const given_name = nameParts[0] || '';
      const surname = nameParts.slice(1).join(' ') || '';

      const billingInfo: PayPalBillingInfo = {
        email_address: invoice.customer_email,
        name: {
          given_name,
          surname
        }
      };

      if (order.customers) {
        const customer = order.customers;
        if (customer.customer_street && customer.customer_delegacion) {
          billingInfo.address = {
            address_line_1: `${customer.customer_street} ${customer.customer_street_number || ''}`.trim(),
            address_line_2: customer.customer_interior_number || undefined,
            admin_area_2: customer.customer_colonia || undefined,
            admin_area_1: customer.customer_delegacion || undefined,
            postal_code: customer.customer_postal_code || undefined,
            country_code: 'MX'
          };
        }

        if (customer.customer_phone) {
          billingInfo.phones = [{
            country_code: '52',
            national_number: customer.customer_phone,
            phone_type: 'MOBILE'
          }];
        }
      }

      const invoiceDate = new Date();
      const dueDate = new Date(invoiceDate);
      dueDate.setDate(dueDate.getDate() + 10);

      const invoiceRequest: PayPalInvoiceRequest = {
        detail: {
          invoice_number: invoice.invoice_number,
          reference: `Order: ${order.order_id}`,
          invoice_date: invoiceDate.toISOString().split('T')[0],
          currency_code: 'MXN',
          note: invoice.invoice_summary || 'Gracias por su pedido de Hola Dieta',
          term: 'No hay reembolsos después de 30 días.',
          memo: `Pedido #${order.order_id} - ${invoice.invoice_number}`,
          payment_term: {
            term_type: 'NET_10',
            due_date: dueDate.toISOString().split('T')[0]
          }
        },
        invoicer: {
          name: {
            given_name: 'Hola',
            surname: 'Dieta'
          },
          email_address: 'yellowdyemx@gmail.com',
          address: {
            address_line_1: 'Dirección de Negocio',
            admin_area_2: 'Ciudad de México',
            admin_area_1: 'CDMX',
            postal_code: '01000',
            country_code: 'MX'
          },
          phones: [{
            country_code: '52',
            national_number: '5579381735',
            phone_type: 'MOBILE'
          }],
          website: 'www.holadieta.com',
          additional_notes: 'Servicio de comidas saludables'
        },
        primary_recipients: [
          {
            billing_info: billingInfo,
            shipping_info: order.customers ? {
              name: {
                given_name: given_name,
                surname: surname
              },
              address: billingInfo.address
            } : undefined
          }
        ],
        items: invoiceItems,
        configuration: {
          partial_payment: {
            allow_partial_payment: false
          },
          allow_tip: false,
          tax_calculated_after_discount: true,
          tax_inclusive: false
        }
      };

      const ivaRate = invoice.tax_amount > 0 && invoice.subtotal > 0
        ? ((invoice.tax_amount / invoice.subtotal) * 100)
        : 16;

      const taxPercentage = ivaRate.toFixed(2);

      console.log('[PayPal Service] Using IVA rate:', taxPercentage + '%');

      if (invoice.delivery_option_price > 0 || invoice.custom_discount_amount > 0) {
        invoiceRequest.amount = {
          breakdown: {}
        };

        if (invoice.delivery_option_price > 0) {
          invoiceRequest.amount.breakdown.shipping = {
            amount: {
              currency_code: 'MXN',
              value: invoice.delivery_option_price.toFixed(2)
            },
            tax: {
              name: 'IVA',
              percent: taxPercentage
            }
          };

          console.log('[PayPal Service] Added shipping:', invoice.delivery_option_price);
        }

        if (invoice.custom_discount_amount > 0) {
          const totalBeforeCustomDiscount = invoice.total_amount + invoice.custom_discount_amount;
          const discountPercentage = totalBeforeCustomDiscount > 0
            ? ((invoice.custom_discount_amount / totalBeforeCustomDiscount) * 100).toFixed(2)
            : '0.00';

          invoiceRequest.amount.breakdown.discount = {
            invoice_discount: {
              percent: discountPercentage,
              amount: {
                currency_code: 'MXN',
                value: invoice.custom_discount_amount.toFixed(2)
              }
            }
          };

          console.log('[PayPal Service] Custom discount (after tax):', {
            amount: invoice.custom_discount_amount,
            percentage: discountPercentage,
            note: 'Applied to total after tax'
          });
        }
      }

      console.log('[PayPal Service] Creating PayPal invoice...');

      const response = await this.makePayPalRequest<PayPalInvoiceResponse>(
        '/v2/invoicing/invoices',
        'POST',
        invoiceRequest
      );

      if (!response) {
        throw new Error('PayPal no devolvió ninguna respuesta');
      }

      if (!response.id) {
        throw new Error('La respuesta de PayPal no contiene el ID de la factura');
      }

      if (!response.status) {
        throw new Error('La respuesta de PayPal no contiene el estado de la factura');
      }

      if (!response.detail) {
        console.warn('[PayPal Service] Response missing detail, fetching full details...');
        return await this.getInvoiceDetails(response.id);
      }

      if (response.amount && response.amount.value) {
        const paypalTotal = parseFloat(response.amount.value);
        const localTotal = invoice.total_amount;
        const difference = Math.abs(paypalTotal - localTotal);

        console.log('[PayPal Service] Total validation:');
        console.log('  Local total:', localTotal.toFixed(2));
        console.log('  PayPal total:', paypalTotal.toFixed(2));
        console.log('  Difference:', difference.toFixed(2));

        if (difference > 0.50) {
          console.error('[PayPal Service] WARNING: Invoice total mismatch!');
        }
      }

      console.log('[PayPal Service] PayPal invoice created successfully');
      return response;
    } catch (error: any) {
      console.error('[PayPal Service] Error creating PayPal invoice:', error);
      throw error;
    }
  }

  private buildInvoiceItems(orderItems: any[], invoice: Invoice): PayPalInvoiceItem[] {
    console.log('[PayPal Service] Building invoice items with NEW pricing logic');
    console.log('[PayPal Service] meal_plan_price is treated as BASE PRICE (without tax)');

    if (!orderItems || orderItems.length === 0) {
      return [];
    }

    const BILLABLE_MEAL_TYPES = ['Desayuno', 'Comida', 'Cena'];

    const ivaRate = invoice.tax_amount > 0 && invoice.subtotal > 0
      ? ((invoice.tax_amount / invoice.subtotal) * 100)
      : 16;

    console.log('[PayPal Service] IVA rate:', ivaRate.toFixed(2) + '%');

    const groupedItems: Record<string, any> = {};

    orderItems.forEach((item, index) => {
      if (!BILLABLE_MEAL_TYPES.includes(item.meal_type)) {
        return;
      }

      if (!item.meal_plans_id || !item.meal_plan_price || item.meal_plan_price <= 0 || !item.quantity || item.quantity <= 0) {
        return;
      }

      const key = `${item.week_name || 'no-week'}_${item.meal_plans_id}`;
      const planName = item.meal_plans_name || item.meal_plan_name || 'Plan sin nombre';

      const basePrice = parseFloat(item.meal_plan_price);

      console.log(`[PayPal Service] Item ${index}: ${planName}, base price: ${basePrice.toFixed(2)}`);

      if (!groupedItems[key]) {
        groupedItems[key] = {
          week_name: item.week_name || 'Semana sin nombre',
          plan_name: planName,
          quantity: 0,
          unit_price: basePrice
        };
      }

      groupedItems[key].quantity += parseInt(item.quantity) || 0;
    });

    const taxPercentage = ivaRate.toFixed(2);
    const items: PayPalInvoiceItem[] = Object.values(groupedItems).map((group) => {
      const totalAmount = group.unit_price * group.quantity;

      const item: PayPalInvoiceItem = {
        name: `${group.plan_name}`,
        description: `${group.week_name} - ${group.quantity} platillos`,
        quantity: '1',
        unit_amount: {
          currency_code: 'MXN',
          value: totalAmount.toFixed(2)
        },
        unit_of_measure: 'QUANTITY'
      };

      if (parseFloat(taxPercentage) > 0) {
        item.tax = {
          name: 'IVA',
          percent: taxPercentage
        };
      }

      console.log(`[PayPal Service] Created item: ${item.name}, amount: ${totalAmount.toFixed(2)}, tax: ${taxPercentage}%`);

      return item;
    });

    console.log('[PayPal Service] Built', items.length, 'invoice items');
    return items;
  }

  async getInvoiceDetails(paypalInvoiceId: string): Promise<PayPalInvoiceResponse> {
    try {
      if (!paypalInvoiceId || paypalInvoiceId.trim() === '') {
        throw new Error('ID de factura de PayPal inválido');
      }

      const response = await this.makePayPalRequest<PayPalInvoiceResponse>(
        `/v2/invoicing/invoices/${paypalInvoiceId}`
      );

      if (!response || !response.id) {
        throw new Error('PayPal devolvió una respuesta inválida');
      }

      return response;
    } catch (error: any) {
      console.error('[PayPal Service] Error getting invoice details:', error);
      throw error;
    }
  }

  async sendInvoice(
    paypalInvoiceId: string,
    subject?: string,
    note?: string
  ): Promise<void> {
    try {
      const sendRequest: PayPalSendInvoiceRequest = {
        send_to_recipient: true,
        send_to_invoicer: false,
        subject: subject || 'Factura de Hola Dieta',
        note: note || 'Gracias por su pedido.'
      };

      await this.makePayPalRequest(
        `/v2/invoicing/invoices/${paypalInvoiceId}/send`,
        'POST',
        sendRequest
      );
    } catch (error) {
      console.error('Error sending PayPal invoice:', error);
      throw error;
    }
  }

  async cancelInvoice(
    paypalInvoiceId: string,
    subject?: string,
    note?: string
  ): Promise<void> {
    try {
      const cancelRequest = {
        subject: subject || 'Factura cancelada',
        note: note || 'Esta factura ha sido cancelada.',
        send_to_invoicer: false,
        send_to_recipient: true
      };

      await this.makePayPalRequest(
        `/v2/invoicing/invoices/${paypalInvoiceId}/cancel`,
        'POST',
        cancelRequest
      );
    } catch (error) {
      console.error('Error cancelling PayPal invoice:', error);
      throw error;
    }
  }

  async deleteInvoice(paypalInvoiceId: string): Promise<void> {
    try {
      await this.makePayPalRequest(
        `/v2/invoicing/invoices/${paypalInvoiceId}`,
        'DELETE'
      );
    } catch (error) {
      console.error('Error deleting PayPal invoice:', error);
      throw error;
    }
  }

  async sendReminder(
    paypalInvoiceId: string,
    subject?: string,
    note?: string
  ): Promise<void> {
    try {
      const reminderRequest = {
        subject: subject || 'Recordatorio de pago - Hola Dieta',
        note: note || 'Recordatorio amigable sobre su factura pendiente.',
        send_to_recipient: true,
        send_to_invoicer: false
      };

      await this.makePayPalRequest(
        `/v2/invoicing/invoices/${paypalInvoiceId}/remind`,
        'POST',
        reminderRequest
      );
    } catch (error) {
      console.error('Error sending PayPal reminder:', error);
      throw error;
    }
  }

  clearAuthCache(): void {
    this.accessToken = null;
    this.tokenExpiry = 0;
  }

  async testConnection(): Promise<void> {
    try {
      await this.getAccessToken();
    } catch (error) {
      console.error('PayPal connection test failed:', error);
      throw error;
    }
  }
}

export const paypalService = new PayPalService();
