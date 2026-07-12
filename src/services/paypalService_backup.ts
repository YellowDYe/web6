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
          throw new Error('Error de autenticación con PayPal. Las credenciales son inválidas. Verifique su Client ID y Client Secret en Admin > Configuración.');
        } else if (response.status === 403) {
          throw new Error('Acceso denegado por PayPal. Verifique que su cuenta de PayPal tenga permisos para crear facturas.');
        } else {
          throw new Error(`Error de autenticación con PayPal (${response.status}). Verifique las credenciales.`);
        }
      }

      console.log('[PayPal Auth] Authentication successful');

      const data: PayPalAuthResponse = await response.json();

      this.accessToken = data.access_token;
      this.tokenExpiry = now + (data.expires_in * 1000) - 60000;

      console.log('[PayPal Auth] Access token cached, expires in', data.expires_in, 'seconds');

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
      if (body) {
        console.log('[PayPal Request Body]', JSON.stringify(body, null, 2));
      }

      const response = await fetch(`${baseUrl}${endpoint}`, requestOptions);

      console.log(`[PayPal Response] HTTP Status: ${response.status} ${response.statusText}`);
      console.log(`[PayPal Response] Content-Type:`, response.headers.get('Content-Type'));

      if (!response.ok) {
        const errorData: PayPalErrorResponse = await response.json().catch(() => ({
          name: 'Error',
          message: 'Error desconocido de PayPal'
        }));

        console.error('[PayPal API Error Response]', JSON.stringify(errorData, null, 2));

        if (response.status === 404) {
          console.error('[PayPal API] Resource not found (404)');
          throw new Error('El recurso especificado no existe en PayPal. La factura puede haber sido eliminada o el ID es inválido.');
        }

        const errorMessage = errorData.details && errorData.details.length > 0
          ? errorData.details.map(d => d.description).join(', ')
          : errorData.message;

        throw new Error(errorMessage);
      }

      if (method === 'DELETE' || response.status === 204) {
        console.log('[PayPal Response] No content (204)');
        return {} as T;
      }

      // Handle 201 Created responses - PayPal may return incomplete data
      if (response.status === 201 && method === 'POST') {
        console.log('[PayPal Response] 201 Created - checking response completeness');
        
        const responseData = await response.json();
        console.log('[PayPal Response Body]', JSON.stringify(responseData, null, 2));

        // Check if we got a link object instead of full invoice
        if (responseData.href && responseData.rel && !responseData.id) {
          console.warn('[PayPal Response] Received link object instead of full invoice');
          
          // Try to extract invoice ID from href or Location header
          const locationHeader = response.headers.get('Location');
          console.log('[PayPal Response] Location header:', locationHeader);
          
          let invoiceId: string | null = null;
          
          if (locationHeader) {
            // Extract ID from Location header (e.g., .../invoices/INV2-XXXX-XXXX-XXXX-XXXX)
            const match = locationHeader.match(/\/invoices\/(INV2-[A-Z0-9-]+)/);
            if (match) {
              invoiceId = match[1];
              console.log('[PayPal Response] Extracted invoice ID from Location:', invoiceId);
            }
          }
          
          if (!invoiceId && responseData.href) {
            // Extract ID from href
            const match = responseData.href.match(/\/invoices\/(INV2-[A-Z0-9-]+)/);
            if (match) {
              invoiceId = match[1];
              console.log('[PayPal Response] Extracted invoice ID from href:', invoiceId);
            }
          }

          if (invoiceId) {
            console.log('[PayPal Response] Fetching full invoice details for:', invoiceId);
            // Make a follow-up GET request to retrieve the full invoice
            return await this.makePayPalRequest<T>(`/v2/invoicing/invoices/${invoiceId}`, 'GET');
          } else {
            console.error('[PayPal Response] Could not extract invoice ID from response');
            throw new Error('PayPal devolvió una respuesta incompleta sin ID de factura');
          }
        }

        // Check if response has required fields for invoice
        if (endpoint.includes('/invoicing/invoices') && !responseData.id) {
          console.warn('[PayPal Response] Invoice response missing ID field');
          throw new Error('La respuesta de PayPal no contiene el ID de la factura');
        }

        return responseData;
      }

      const responseData = await response.json();
      console.log('[PayPal Response Body]', JSON.stringify(responseData, null, 2));
      return responseData;
    } catch (error: any) {
      console.error('[PayPal Request] Error occurred:', error);

      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Error de conexión con PayPal. Verifique su conexión a internet e intente nuevamente.');
      }

      if (error.message && (error.message.includes('timeout') || error.message.includes('ETIMEDOUT'))) {
        throw new Error('Tiempo de espera agotado al conectar con PayPal. Intente nuevamente.');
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
      console.log('[PayPal Service] Building invoice items from order items:', orderItems.length);
      console.log('[PayPal Service] Order items data:', JSON.stringify(orderItems, null, 2));

      const invoiceItems: PayPalInvoiceItem[] = this.buildInvoiceItems(orderItems, invoice);

      console.log('[PayPal Service] Built invoice items:', JSON.stringify(invoiceItems, null, 2));

      if (invoiceItems.length === 0) {
        console.error('[PayPal Service] CRITICAL: No invoice items were built from order items!');
        throw new Error('No se pudieron generar artículos de factura de PayPal. Verifique que el pedido tenga platillos válidos con precios.');
      }

      console.log('[PayPal Service] Building billing information...');
      console.log('[PayPal Service] Invoice customer name:', invoice.customer_name);
      console.log('[PayPal Service] Invoice customer email:', invoice.customer_email);
      console.log('[PayPal Service] Order has customers data?', !!order.customers);

      const nameParts = invoice.customer_name.split(' ');
      const given_name = nameParts[0] || '';
      const surname = nameParts.slice(1).join(' ') || '';

      console.log('[PayPal Service] Name parts - Given:', given_name, 'Surname:', surname);

      const billingInfo: PayPalBillingInfo = {
        email_address: invoice.customer_email,
        name: {
          given_name,
          surname
        }
      };

      if (order.customers) {
        const customer = order.customers;
        console.log('[PayPal Service] Customer data available:', {
          hasStreet: !!customer.customer_street,
          hasDelegacion: !!customer.customer_delegacion,
          hasPhone: !!customer.customer_phone
        });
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

      // Calculate due date (10 days after invoice date)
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
          tax_calculated_after_discount: false,
          tax_inclusive: false
        }
      };

      // Calculate IVA rate from invoice data
      const ivaRate = invoice.tax_amount > 0 && invoice.subtotal > 0
        ? ((invoice.tax_amount / invoice.subtotal) * 100)
        : 16; // Default to 16% if no tax data

      const taxPercentage = ivaRate.toFixed(2);

      console.log('[PayPal Service] Using IVA rate:', taxPercentage + '%');

      // Always include amount breakdown if there's delivery or discount
      if (invoice.delivery_option_price > 0 || invoice.custom_discount_amount > 0) {
        invoiceRequest.amount = {
          breakdown: {}
        };

        if (invoice.delivery_option_price > 0) {
          // FIXED: Delivery should also have IVA applied (not 0%)
          // invoice.delivery_option_price is already WITHOUT IVA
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

          console.log('[PayPal Service] Shipping breakdown:', {
            amountWithoutIVA: invoice.delivery_option_price.toFixed(2),
            taxPercent: taxPercentage,
            note: 'PayPal will apply IVA to delivery cost'
          });
        }

        // Calculate total discount amount (this should already include all discounts applied)
        if (invoice.custom_discount_amount > 0) {
          // CRITICAL: invoice.custom_discount_amount contains the WITH-IVA discount amount
          // invoice.subtotal contains the WITHOUT-IVA meals+delivery after discount
          // We need to:
          // 1. Convert discount from WITH-IVA to WITHOUT-IVA
          // 2. Calculate pre-discount subtotal by adding back the WITHOUT-IVA discount

          // Convert the WITH-IVA discount to WITHOUT-IVA discount
          // discountWithIVA / (1 + ivaRate/100) = discountWithoutIVA
          const discountWithoutIVA = invoice.custom_discount_amount / (1 + (ivaRate / 100));

          // invoice.subtotal already has the discount deducted and IVA removed
          // So: invoice.subtotal = mealsWithoutIVA - discountWithoutIVA + deliveryWithoutIVA

          const mealsSubtotalAfterDiscount = invoice.subtotal - invoice.delivery_option_price;
          const mealsSubtotalBeforeDiscount = mealsSubtotalAfterDiscount + discountWithoutIVA;

          // The pre-discount subtotal for items only (excluding delivery)
          const preDiscountItemsSubtotal = mealsSubtotalBeforeDiscount;

          console.log('[PayPal Service] Discount calculation:', {
            invoiceSubtotal: invoice.subtotal,
            deliverySubtotal: invoice.delivery_option_price,
            mealsSubtotalAfterDiscount: mealsSubtotalAfterDiscount.toFixed(2),
            customDiscountAmountWithIVA: invoice.custom_discount_amount.toFixed(2),
            customDiscountAmountWithoutIVA: discountWithoutIVA.toFixed(2),
            mealsSubtotalBeforeDiscount: mealsSubtotalBeforeDiscount.toFixed(2),
            preDiscountItemsSubtotal: preDiscountItemsSubtotal.toFixed(2)
          });

          // Calculate the discount percentage based on the pre-discount items subtotal
          const discountPercentage = preDiscountItemsSubtotal > 0
            ? ((discountWithoutIVA / preDiscountItemsSubtotal) * 100).toFixed(2)
            : '0.00';

          invoiceRequest.amount.breakdown.discount = {
            invoice_discount: {
              percent: discountPercentage,
              amount: {
                currency_code: 'MXN',
                value: discountWithoutIVA.toFixed(2)
              }
            }
          };

          console.log('[PayPal Service] Discount breakdown:', {
            preDiscountItemsSubtotal: preDiscountItemsSubtotal.toFixed(2),
            discountAmountWithIVA: invoice.custom_discount_amount.toFixed(2),
            discountAmountWithoutIVA: discountWithoutIVA.toFixed(2),
            discountPercentage: discountPercentage + '%',
            note: 'Discount converted from WITH-IVA to WITHOUT-IVA, applied to items only'
          });
        }
      }

      console.log('[PayPal Service] Invoice request structure:', JSON.stringify({
        detail: invoiceRequest.detail,
        invoicer: invoiceRequest.invoicer,
        primary_recipients_count: invoiceRequest.primary_recipients.length,
        items_count: invoiceRequest.items.length,
        configuration: invoiceRequest.configuration,
        amount: invoiceRequest.amount
      }, null, 2));

      console.log('[PayPal Service] ===== CREATING PAYPAL INVOICE =====');
      console.log('[PayPal Service] Invoice Number:', invoice.invoice_number);
      console.log('[PayPal Service] Customer Email:', invoice.customer_email);
      console.log('[PayPal Service] Customer Name:', invoice.customer_name);
      console.log('[PayPal Service] Total Amount:', invoice.total_amount);
      console.log('[PayPal Service] Order Items Count:', orderItems.length);

      const startTime = Date.now();
      const response = await this.makePayPalRequest<PayPalInvoiceResponse>(
        '/v2/invoicing/invoices',
        'POST',
        invoiceRequest
      );
      const endTime = Date.now();

      console.log(`[PayPal Service] ===== RECEIVED RESPONSE IN ${endTime - startTime}ms =====`);
      console.log('[PayPal Service] Response Type:', typeof response);
      console.log('[PayPal Service] Response Keys:', response ? Object.keys(response) : 'null');

      if (!response) {
        console.error('[PayPal Service] CRITICAL: Response is null or undefined');
        throw new Error('PayPal no devolvió ninguna respuesta');
      }

      console.log('[PayPal Service] Validating response structure...');
      console.log('[PayPal Service] Has ID field?', 'id' in response, '- Value:', response.id || 'MISSING');
      console.log('[PayPal Service] Has status field?', 'status' in response, '- Value:', response.status || 'MISSING');
      console.log('[PayPal Service] Has detail field?', 'detail' in response, '- Keys:', response.detail ? Object.keys(response.detail) : 'MISSING');

      if (!response.id) {
        console.error('[PayPal Service] CRITICAL: Response missing ID field!');
        console.error('[PayPal Service] Full response object:', JSON.stringify(response, null, 2));
        throw new Error('La respuesta de PayPal no contiene el ID de la factura');
      }

      if (!response.status) {
        console.error('[PayPal Service] CRITICAL: Response missing status field!');
        throw new Error('La respuesta de PayPal no contiene el estado de la factura');
      }

      if (!response.detail) {
        console.warn('[PayPal Service] WARNING: Response missing detail object, fetching full details...');
        // Fetch the complete invoice details
        return await this.getInvoiceDetails(response.id);
      }

      // Validate that PayPal's calculated total matches our local invoice total
      if (response.amount && response.amount.value) {
        const paypalTotal = parseFloat(response.amount.value);
        const localTotal = invoice.total_amount;
        const difference = Math.abs(paypalTotal - localTotal);

        console.log('[PayPal Service] ===== TOTAL VALIDATION =====');
        console.log('[PayPal Service] Local Invoice Total:', localTotal.toFixed(2));
        console.log('[PayPal Service] PayPal Invoice Total:', paypalTotal.toFixed(2));
        console.log('[PayPal Service] Difference:', difference.toFixed(2));

        if (difference > 0.50) {
          console.error('[PayPal Service] ERROR: Invoice total mismatch!');
          console.error('[PayPal Service] This indicates a calculation error in the PayPal invoice.');
          console.error('[PayPal Service] Local subtotal:', invoice.subtotal.toFixed(2));
          console.error('[PayPal Service] Local tax:', invoice.tax_amount.toFixed(2));
          console.error('[PayPal Service] Local total:', localTotal.toFixed(2));

          if (response.amount.breakdown) {
            console.error('[PayPal Service] PayPal breakdown:', JSON.stringify(response.amount.breakdown, null, 2));
          }

          console.warn('[PayPal Service] WARNING: Continuing despite mismatch, but this should be investigated!');
        } else {
          console.log('[PayPal Service] ✓ Invoice totals match (difference: ' + difference.toFixed(2) + ')');
        }

        // Log detailed breakdown comparison
        if (response.amount.breakdown) {
          console.log('[PayPal Service] ===== BREAKDOWN COMPARISON =====');

          if (response.amount.breakdown.item_total) {
            const paypalItemTotal = parseFloat(response.amount.breakdown.item_total.value);
            const localItemTotal = invoice.subtotal - invoice.delivery_option_price;
            console.log('[PayPal Service] Items - Local:', localItemTotal.toFixed(2), 'PayPal:', paypalItemTotal.toFixed(2), 'Diff:', Math.abs(paypalItemTotal - localItemTotal).toFixed(2));
          }

          if (response.amount.breakdown.shipping) {
            const paypalShipping = parseFloat(response.amount.breakdown.shipping.amount.value);
            console.log('[PayPal Service] Shipping - Local:', invoice.delivery_option_price.toFixed(2), 'PayPal:', paypalShipping.toFixed(2), 'Diff:', Math.abs(paypalShipping - invoice.delivery_option_price).toFixed(2));
          }

          if (response.amount.breakdown.discount) {
            const paypalDiscount = parseFloat(response.amount.breakdown.discount.invoice_discount?.amount?.value || '0');
            const localDiscount = invoice.custom_discount_amount / (1 + (ivaRate / 100));
            console.log('[PayPal Service] Discount - Local (no IVA):', localDiscount.toFixed(2), 'PayPal:', paypalDiscount.toFixed(2), 'Diff:', Math.abs(paypalDiscount - localDiscount).toFixed(2));
          }

          if (response.amount.breakdown.tax_total) {
            const paypalTax = parseFloat(response.amount.breakdown.tax_total.value);
            console.log('[PayPal Service] Tax - Local:', invoice.tax_amount.toFixed(2), 'PayPal:', paypalTax.toFixed(2), 'Diff:', Math.abs(paypalTax - invoice.tax_amount).toFixed(2));
          }
        }
      }

      return response;
    } catch (error: any) {
      console.error('[PayPal Service] Error creating PayPal draft invoice:', error);
      console.error('[PayPal Service] Error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack
      });

      if (error.message && error.message.includes('PayPal')) {
        throw error;
      }

      throw new Error(`Error al crear factura de PayPal: ${error.message || 'Error desconocido'}`);
    }
  }

  private buildInvoiceItems(orderItems: any[], invoice: Invoice): PayPalInvoiceItem[] {
    console.log('[PayPal Service] ===== BUILDING INVOICE ITEMS =====');
    console.log('[PayPal Service] Total order items:', orderItems.length);

    if (!orderItems || orderItems.length === 0) {
      console.error('[PayPal Service] No order items provided to buildInvoiceItems');
      return [];
    }

    // Define billable meal types (excluding colaciones)
    const BILLABLE_MEAL_TYPES = ['Desayuno', 'Comida', 'Cena'];

    // Get IVA rate from invoice data
    const ivaRate = invoice.tax_amount > 0 && invoice.subtotal > 0
      ? ((invoice.tax_amount / invoice.subtotal) * 100)
      : 16; // Default to 16% if no tax data

    console.log('[PayPal Service] IVA rate:', ivaRate.toFixed(2) + '%');
    console.log('[PayPal Service] Invoice subtotal (WITHOUT IVA):', invoice.subtotal);
    console.log('[PayPal Service] Invoice tax amount:', invoice.tax_amount);
    console.log('[PayPal Service] Invoice total:', invoice.total_amount);

    const groupedItems: Record<string, any> = {};
    let skippedItems = 0;
    const skippedReasons: string[] = [];

    orderItems.forEach((item, index) => {
      console.log(`[PayPal Service] Processing item ${index}:`, {
        week_name: item.week_name,
        meal_plans_id: item.meal_plans_id,
        meal_plans_name: item.meal_plans_name,
        meal_plan_name: item.meal_plan_name,
        quantity: item.quantity,
        meal_plan_price: item.meal_plan_price,
        meal_type: item.meal_type
      });

      // Skip non-billable meal types (colaciones)
      if (!BILLABLE_MEAL_TYPES.includes(item.meal_type)) {
        console.warn(`[PayPal Service] Skipping item ${index}: non-billable meal type '${item.meal_type}'`);
        skippedReasons.push(`Item ${index}: tipo de comida no facturable`);
        skippedItems++;
        return;
      }

      if (!item.meal_plans_id) {
        console.warn(`[PayPal Service] Skipping item ${index}: missing meal_plans_id`);
        skippedReasons.push(`Item ${index}: sin ID de plan`);
        skippedItems++;
        return;
      }

      if (!item.meal_plan_price || parseFloat(item.meal_plan_price) <= 0) {
        console.warn(`[PayPal Service] Skipping item ${index}: invalid meal_plan_price`);
        skippedReasons.push(`Item ${index}: precio inválido`);
        skippedItems++;
        return;
      }

      if (!item.quantity || parseInt(item.quantity) <= 0) {
        console.warn(`[PayPal Service] Skipping item ${index}: invalid quantity`);
        skippedReasons.push(`Item ${index}: cantidad inválida`);
        skippedItems++;
        return;
      }

      const key = `${item.week_name || 'no-week'}_${item.meal_plans_id}`;
      const planName = item.meal_plans_name || item.meal_plan_name || 'Plan sin nombre';

      console.log(`[PayPal Service] Item ${index} plan name resolved to: "${planName}"`);

      // CRITICAL FIX: Convert WITH-IVA price to WITHOUT-IVA price
      // meal_plan_price includes IVA, but PayPal needs the base price (without IVA)
      // because PayPal will apply the tax percentage separately
      const priceWithIVA = parseFloat(item.meal_plan_price);
      const priceWithoutIVA = priceWithIVA / (1 + (ivaRate / 100));

      console.log(`[PayPal Service] Item ${index} price conversion: WITH-IVA=${priceWithIVA.toFixed(2)}, WITHOUT-IVA=${priceWithoutIVA.toFixed(2)}`);

      if (!groupedItems[key]) {
        groupedItems[key] = {
          week_name: item.week_name || 'Semana sin nombre',
          plan_name: planName,
          quantity: 0,
          unit_price: priceWithoutIVA // Use WITHOUT-IVA price
        };
      }

      groupedItems[key].quantity += parseInt(item.quantity) || 0;
    });

    console.log('[PayPal Service] Grouped items:', groupedItems);
    console.log('[PayPal Service] Skipped items count:', skippedItems);

    if (skippedItems > 0) {
      console.warn('[PayPal Service] Skipped items reasons:', skippedReasons);
    }

    const taxPercentage = ivaRate.toFixed(2);
    console.log('[PayPal Service] Tax percentage to apply:', taxPercentage + '%');

    // Calculate expected items subtotal (should match a portion of invoice.subtotal)
    let calculatedItemsSubtotal = 0;

    const items: PayPalInvoiceItem[] = Object.values(groupedItems).map((group) => {
      // Now using WITHOUT-IVA prices, so this is the correct base amount
      const totalAmountWithoutIVA = group.unit_price * group.quantity;
      calculatedItemsSubtotal += totalAmountWithoutIVA;

      console.log(`[PayPal Service] Creating PayPal item: ${group.plan_name}, quantity: ${group.quantity}, unit_price_without_IVA: ${group.unit_price.toFixed(2)}, total_without_IVA: ${totalAmountWithoutIVA.toFixed(2)}`);

      const item: PayPalInvoiceItem = {
        name: `${group.plan_name}`,
        description: `${group.week_name} - ${group.quantity} platillos`,
        quantity: '1',
        unit_amount: {
          currency_code: 'MXN',
          value: totalAmountWithoutIVA.toFixed(2)
        },
        unit_of_measure: 'QUANTITY'
      };

      if (parseFloat(taxPercentage) > 0) {
        item.tax = {
          name: 'IVA',
          percent: taxPercentage
        };
      }

      return item;
    });

    console.log('[PayPal Service] Final PayPal items count:', items.length);
    console.log('[PayPal Service] Calculated items subtotal (WITHOUT IVA):', calculatedItemsSubtotal.toFixed(2));
    console.log('[PayPal Service] Expected meals subtotal from invoice:', (invoice.subtotal - invoice.delivery_option_price).toFixed(2));

    // Validation: Check if calculated subtotal matches expected
    const expectedMealsSubtotal = invoice.subtotal - invoice.delivery_option_price;
    const subtotalDifference = Math.abs(calculatedItemsSubtotal - expectedMealsSubtotal);

    if (subtotalDifference > 0.50) {
      console.warn('[PayPal Service] WARNING: Items subtotal mismatch!');
      console.warn('[PayPal Service] Calculated:', calculatedItemsSubtotal.toFixed(2));
      console.warn('[PayPal Service] Expected:', expectedMealsSubtotal.toFixed(2));
      console.warn('[PayPal Service] Difference:', subtotalDifference.toFixed(2));
    } else {
      console.log('[PayPal Service] ✓ Items subtotal matches expected value (difference: ' + subtotalDifference.toFixed(2) + ')');
    }

    if (items.length === 0) {
      console.error('[PayPal Service] CRITICAL: No valid items could be built from order items');
      console.error('[PayPal Service] Original order items count:', orderItems.length);
      console.error('[PayPal Service] Skipped items:', skippedItems);
    }

    return items;
  }

  async getInvoiceDetails(paypalInvoiceId: string): Promise<PayPalInvoiceResponse> {
    try {
      if (!paypalInvoiceId || paypalInvoiceId.trim() === '') {
        throw new Error('ID de factura de PayPal inválido o vacío');
      }

      console.log('[PayPal Service] Fetching invoice details for:', paypalInvoiceId);

      const response = await this.makePayPalRequest<PayPalInvoiceResponse>(
        `/v2/invoicing/invoices/${paypalInvoiceId}`
      );

      if (!response || !response.id) {
        throw new Error('PayPal devolvió una respuesta inválida sin ID de factura');
      }

      console.log('[PayPal Service] Successfully retrieved invoice details');
      return response;
    } catch (error: any) {
      console.error('[PayPal Service] Error getting PayPal invoice details:', error);

      if (error.message && error.message.includes('no existe en PayPal')) {
        throw error;
      }

      if (error.message && (error.message.includes('404') || error.message.includes('not found'))) {
        throw new Error('El recurso especificado no existe en PayPal. La factura puede haber sido eliminada.');
      }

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
        note: note || 'Gracias por su pedido. Por favor revise su factura adjunta.'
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
        note: note || 'Este es un recordatorio amigable sobre su factura pendiente. Por favor, revise y procese el pago cuando sea conveniente.',
        send_to_recipient: true,
        send_to_invoicer: false
      };

      await this.makePayPalRequest(
        `/v2/invoicing/invoices/${paypalInvoiceId}/remind`,
        'POST',
        reminderRequest
      );
    } catch (error) {
      console.error('Error sending PayPal invoice reminder:', error);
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
