import React, { useState, useEffect } from 'react';
import { FileText, Calculator, DollarSign, Percent } from 'lucide-react';
import { PendingOrderItem, BILLABLE_MEAL_TYPES } from '../../types/orderMenu';
import { DeliveryOption } from '../../types/deliveryOption';
import { Discount } from '../../types/discount';
import { InvoiceLineItem } from '../../types/invoice';
import { taxService } from '../../services/taxService';
import { supabase } from '../../config/supabase';
import { calculatePriceBreakdown } from '../../utils/priceCalculations';

interface InvoiceGenerationSectionProps {
  orderItems: PendingOrderItem[];
  selectedDeliveryOption: DeliveryOption | null;
  appliedDiscounts: Discount[];
  totalDiscountAmount: number;
  couponDiscountAmount?: number;
  customDiscountAmount: number;
  disabled?: boolean;
}

const InvoiceGenerationSection: React.FC<InvoiceGenerationSectionProps> = ({
  orderItems,
  selectedDeliveryOption,
  appliedDiscounts,
  totalDiscountAmount,
  couponDiscountAmount = 0,
  customDiscountAmount,
  disabled = false
}) => {
  const [ivaRate, setIvaRate] = useState<number>(16); // Default 16%
  const [loadingTax, setLoadingTax] = useState(true);
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [loadingInvoiceNumber, setLoadingInvoiceNumber] = useState(true);

  // Load IVA rate from database
  useEffect(() => {
    const loadIVARate = async () => {
      try {
        setLoadingTax(true);
        const ivaData = await taxService.getDefaultIVA();
        if (ivaData) {
          setIvaRate(ivaData.tax_percentage);
        }
      } catch (error) {
        console.error('Error loading IVA rate:', error);
        // Keep default 16% if error
      } finally {
        setLoadingTax(false);
      }
    };

    loadIVARate();
  }, []);

  // Preview next invoice number by reading the current state without consuming it
  useEffect(() => {
    const previewInvoiceNumber = async () => {
      try {
        setLoadingInvoiceNumber(true);
        const currentYear = new Date().getFullYear();

        const { data, error } = await supabase
          .from('invoice_number_state')
          .select('current_year, current_counter')
          .eq('id', 1)
          .maybeSingle();

        if (error || !data) {
          setInvoiceNumber(`${currentYear}-???`);
          return;
        }

        const year = data.current_year === currentYear ? data.current_year : currentYear;
        const nextCounter = data.current_year === currentYear ? data.current_counter + 1 : 1;
        setInvoiceNumber(`${year}-${nextCounter.toString().padStart(3, '0')}`);
      } catch (error) {
        console.error('Error previewing invoice number:', error);
        const currentYear = new Date().getFullYear();
        setInvoiceNumber(`${currentYear}-???`);
      } finally {
        setLoadingInvoiceNumber(false);
      }
    };

    previewInvoiceNumber();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  // Generate invoice summary text
  const generateInvoiceSummary = (): string => {
    const lineItems = generateLineItems();
    const mealsSummary = lineItems
      .map(item => `${item.week_name}, ${item.plan_name}, ${item.total_dishes} platillo${item.total_dishes !== 1 ? 's' : ''}`)
      .join(' / ');
    
    const discountSummary = appliedDiscounts.length > 0 && totalDiscountAmount > 0 
      ? ` / Descuentos: ${appliedDiscounts.map(d => `${d.discount_name} (${d.discount_percentage}%)`).join(', ')}`
      : '';
    
    return mealsSummary + discountSummary;
  };

  // Generate line items grouped by week and plan
  const generateLineItems = (): InvoiceLineItem[] => {
    const grouped = orderItems
      .filter(item => BILLABLE_MEAL_TYPES.includes(item.meal_type as any))
      .reduce((groups, item) => {
        const key = `${item.week_name}_${item.meal_plans_id}`;
        if (!groups[key]) {
          groups[key] = {
            week_name: item.week_name,
            plan_name: item.meal_plan_name,
            total_dishes: 0,
            subtotal: 0
          };
        }
        groups[key].total_dishes += item.quantity;
        groups[key].subtotal += item.meal_plan_price * item.quantity;
        return groups;
      }, {} as Record<string, InvoiceLineItem>);

    return Object.values(grouped);
  };

  // Calculate items subtotal (before any discounts)
  const itemsSubtotal = orderItems
    .filter(item => BILLABLE_MEAL_TYPES.includes(item.meal_type as any))
    .reduce((total, item) => total + (item.meal_plan_price * item.quantity), 0);

  // Get delivery price
  const deliveryPrice = selectedDeliveryOption ? selectedDeliveryOption.delivery_options_price : 0;

  // Use centralized price calculation utility
  const priceBreakdown = calculatePriceBreakdown(
    itemsSubtotal,
    totalDiscountAmount,
    deliveryPrice,
    couponDiscountAmount,
    customDiscountAmount,
    ivaRate
  );

  const lineItems = generateLineItems();
  const invoiceSummary = generateInvoiceSummary();

  if (orderItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 lg:p-6 mx-1 sm:mx-0">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-success-100 p-2 rounded-lg">
            <FileText className="w-5 h-5 text-success-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            Ticket de venta
          </h2>
        </div>
        
        <div className="text-center py-8">
          <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No hay elementos para facturar
          </h3>
          <p className="text-gray-600">
            Agrega elementos al pedido para generar la factura
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="bg-success-100 p-2 rounded-lg">
          <FileText className="w-5 h-5 text-success-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 font-poppins">
          Ticket de Venta
        </h2>
      </div>

      <div className="space-y-6">
        {/* Invoice Number Preview */}
        <div className="bg-gray-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-700">Número de Ticket</h3>
              {loadingInvoiceNumber ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-gray-600">Generando...</span>
                </div>
              ) : (
                <p className="text-lg font-semibold text-gray-900 font-mono">
                  {invoiceNumber}
                </p>
              )}
            </div>
            <div className="bg-primary-100 p-2 rounded-lg">
              <Calculator className="w-5 h-5 text-primary-600" />
            </div>
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <h3 className="text-sm font-medium text-blue-900 mb-3">
            Resumen de Platillos por Semana y Plan
          </h3>
          
          {lineItems.length > 0 ? (
            <div className="space-y-2">
              {lineItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <span className="text-blue-800">
                    {item.week_name}, {item.plan_name}, {item.total_dishes} platillo{item.total_dishes !== 1 ? 's' : ''}
                  </span>
                  <span className="font-medium text-blue-900">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
              
              {/* Show applied discounts */}
              {appliedDiscounts.length > 0 && totalDiscountAmount > 0 && (
                <div className="pt-2 border-t border-blue-300">
                  {appliedDiscounts.map((discount, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <Percent className="w-3 h-3 text-green-600" />
                        <span className="text-green-800">
                          Descuento {discount.discount_name} ({discount.discount_percentage}%)
                        </span>
                      </div>
                      <span className="font-medium text-green-900">
                        -{formatCurrency(totalDiscountAmount / appliedDiscounts.length)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-semibold pt-1 border-t border-blue-300 mt-2">
                    <span className="text-blue-900">Subtotal después de descuentos:</span>
                    <span className="text-blue-900">
                      {formatCurrency(priceBreakdown.subtotalAfterPlanDiscounts)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-blue-700">
              No hay platillos facturables seleccionados
            </p>
          )}
        </div>

        {/* Tax Calculations */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
            <DollarSign className="w-4 h-4 mr-2" />
            Cálculo de Impuestos
          </h3>

          <div className="space-y-3">
            {/* Subtotal after plan discounts */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Subtotal (comidas después de descuentos):</span>
              <span className="font-medium text-gray-900">
                {formatCurrency(priceBreakdown.subtotalAfterPlanDiscounts)}
              </span>
            </div>

            {/* IVA on items */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                IVA platillos ({ivaRate}%):
                {loadingTax && <span className="ml-1 text-xs">(cargando...)</span>}
              </span>
              <span className="font-medium text-gray-900">
                {formatCurrency(priceBreakdown.taxAmount)}
              </span>
            </div>

            {/* Delivery Fee */}
            {selectedDeliveryOption && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Envío ({selectedDeliveryOption.delivery_options_name}):
                  </span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(priceBreakdown.deliveryPrice)}
                  </span>
                </div>

                {/* IVA on delivery */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">IVA envío ({ivaRate}%):</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(priceBreakdown.deliveryTaxAmount)}
                  </span>
                </div>
              </>
            )}

            {/* Total with taxes (before coupon and custom discounts) */}
            <div className="pt-3 border-t border-gray-300">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-gray-900">
                  Total con Impuestos:
                </span>
                <span className="text-2xl font-bold text-gray-900 font-poppins">
                  {formatCurrency(priceBreakdown.subtotalAfterPlanDiscounts + priceBreakdown.taxAmount + priceBreakdown.deliveryPrice + priceBreakdown.deliveryTaxAmount)}
                </span>
              </div>
            </div>

            {/* Coupon Discount - Applied after taxes */}
            {couponDiscountAmount > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-purple-600 font-medium">Descuento de cupón:</span>
                  <span className="font-medium text-purple-600">
                    -{formatCurrency(couponDiscountAmount)}
                  </span>
                </div>

                {/* Total after coupon discount (before custom discount) */}
                {customDiscountAmount === 0 && (
                  <div className="pt-3 border-t border-gray-400">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-gray-900">
                        Total Final:
                      </span>
                      <span className="text-2xl font-bold text-primary-600 font-poppins">
                        {formatCurrency(priceBreakdown.finalTotal)}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Custom Discount - Applied to final total */}
            {customDiscountAmount > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-yellow-600 font-medium">Descuento personalizado:</span>
                  <span className="font-medium text-yellow-600">
                    -{formatCurrency(customDiscountAmount)}
                  </span>
                </div>

                {/* Final Total after custom discount */}
                <div className="pt-3 border-t border-gray-400">
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-gray-900">
                      Total Final:
                    </span>
                    <span className="text-2xl font-bold text-primary-600 font-poppins">
                      {formatCurrency(priceBreakdown.finalTotal)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Show final total if no discounts */}
            {couponDiscountAmount === 0 && customDiscountAmount === 0 && (
              <div className="pt-3 border-t border-gray-400">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-gray-900">
                    Total Final:
                  </span>
                  <span className="text-2xl font-bold text-primary-600 font-poppins">
                    {formatCurrency(priceBreakdown.finalTotal)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>


        {/* Note about tax calculation */}
        <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
          <p>
            <strong>Nota:</strong> Los descuentos de plan se aplican antes del cálculo de impuestos. Los descuentos de cupón se aplican después de los impuestos. Los descuentos personalizados se aplican al final.
            El IVA se calcula por separado sobre los platillos y el envío. Las colaciones no se incluyen en el cálculo según la configuración del sistema.
          </p>
        </div>
      </div>
    </div>
  );
};

export default InvoiceGenerationSection;