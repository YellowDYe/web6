import React, { useState, useEffect } from 'react';
import { X, FileText, Calendar, User, Mail, Calculator, Download, Share2, Loader as Loader2, CircleAlert as AlertCircle, UtensilsCrossed, Truck, DollarSign, Copy, CheckCircle } from 'lucide-react';
import { OrderWithDetails } from '../../types/order';
import { Invoice } from '../../types/invoice';
import { invoiceService } from '../../services/invoiceService';
import { discountService } from '../../services/discountService';
import { orderService } from '../../services/orderService';
import { supabase } from '../../config/supabase';
import { customerService } from '../../services/customerService';
import { Discount } from '../../types/discount';
import { BILLABLE_MEAL_TYPES } from '../../types/orderMenu';
import PayPalInvoiceModal from './PayPalInvoiceModal';
import FacturaCFDIModal from './FacturaCFDIModal';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderWithDetails | null;
}

const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  order
}) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [appliedDiscounts, setAppliedDiscounts] = useState<Discount[]>([]);
  const [totalDiscountAmount, setTotalDiscountAmount] = useState<number>(0);
  const [orderMenuItems, setOrderMenuItems] = useState<any[]>([]);
  const [customer, setCustomer] = useState<any>(null);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const [paypalError, setPaypalError] = useState<string | null>(null);
  const [showCFDIModal, setShowCFDIModal] = useState(false);
  const [orderItemsLoading, setOrderItemsLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [couponCode, setCouponCode] = useState<string | null>(null);

  // Generate line items from actual order data instead of parsing invoice summary
  const generateLineItemsFromOrder = () => {
    if (!orderMenuItems || orderMenuItems.length === 0) return [];
    
    // Debug: Log the order structure to understand the data
    console.log('Order structure:', order);
    console.log('Order weeks:', order?.weeks);
    
    // Build a map of order_week_id to week_name using the weeks relationship
    const weekNameMap: Record<string, string> = {};
    
    if (order && order.weeks) {
      order.weeks.forEach((orderWeek: any) => {
        console.log('Processing order week:', orderWeek);
        console.log('Order week keys:', Object.keys(orderWeek));
        console.log('Order week order_week_id:', orderWeek.order_week_id);
        console.log('Order week weeks object:', orderWeek.weeks);
        console.log('Order week weeks keys:', orderWeek.weeks ? Object.keys(orderWeek.weeks) : 'No weeks object');
        if (orderWeek.order_week_id && orderWeek.weeks && orderWeek.weeks.week_name) {
          const weekName = orderWeek.weeks.week_name;
          console.log('Week name for', orderWeek.order_week_id, ':', weekName);
          weekNameMap[orderWeek.order_week_id] = weekName;
        }
      });
    }
    
    console.log('Week name map:', weekNameMap);
    
    const grouped = orderMenuItems
      .filter(item => BILLABLE_MEAL_TYPES.includes(item.meal_type as any))
      .reduce((groups, item) => {
        // Get week name from the map using order_week_id
        const weekName = weekNameMap[item.order_week_id] || `Semana desconocida`;
        console.log('Menu item week mapping:', item.order_week_id, '->', weekName);
        const key = `${weekName}_${item.meal_plans_id}`;
        if (!groups[key]) {
          groups[key] = {
            week_name: weekName,
            plan_name: item.meal_plan_name,
            total_dishes: 0,
            subtotal: 0
          };
        }
        groups[key].total_dishes += item.quantity;
        groups[key].subtotal += (item.meal_plan_price || 0) * item.quantity;
        return groups;
      }, {} as Record<string, any>);

    console.log('Grouped line items:', Object.values(grouped));
    return Object.values(grouped);
  };

  useEffect(() => {
    if (isOpen && order) {
      loadInvoice();
      loadDiscountsAndOrderItems();
      loadCouponCode();
    }
  }, [isOpen, order]);

  const loadCouponCode = async () => {
    if (!order) return;

    try {
      const { data, error } = await supabase
        .from('coupon_usage')
        .select('coupons(code)')
        .eq('order_id', order.id)
        .maybeSingle();

      if (!error && data && data.coupons) {
        setCouponCode((data.coupons as any).code);
      }
    } catch (err) {
      console.warn('Failed to load coupon code:', err);
    }
  };

  const loadDiscountsAndOrderItems = async () => {
    if (!order) return;

    try {
      setLoading(true);
      setOrderItemsLoading(true);

      // Load discounts
      let discountsData;
      try {
        discountsData = await discountService.getAllDiscounts();
      } catch (discountError) {
        console.warn('Failed to load discounts:', discountError);
        discountsData = [];
      }

      setDiscounts(discountsData);

      // Load complete order details with menu items
      try {
        const orderDetails = await orderService.getOrderWithDetails(order.id);

        if (orderDetails && orderDetails.menuItems) {
          console.log('[Invoice Modal] Loaded order menu items:', orderDetails.menuItems.length);
          console.log('[Invoice Modal] Menu items data:', orderDetails.menuItems);

          setOrderMenuItems(orderDetails.menuItems);

          calculateAndApplyDiscounts(orderDetails.menuItems, discountsData);
        } else {
          console.warn('[Invoice Modal] No menu items found in order details');
          setOrderMenuItems([]);
        }
      } catch (orderDetailsError) {
        console.error('[Invoice Modal] Failed to load order details:', orderDetailsError);
        setOrderMenuItems([]);
      }

      // Load customer data
      let customerData = null;
      try {
        customerData = await customerService.getCustomerByHumanReadableId(order.customer_id);
      } catch (customerError) {
        console.warn('Failed to load customer data:', customerError);
      }

      setCustomer(customerData);

    } catch (error) {
      console.error('Error in loadDiscountsAndOrderItems:', error);
      setError('Error al cargar los datos de la factura. Por favor, verifica tu conexión e intenta nuevamente.');
    } finally {
      setLoading(false);
      setOrderItemsLoading(false);
    }
  };

  const loadDiscountsAndOrderItemsOld = async () => {
    try {
      setIsLoading(true);

      // Load discounts
      const discountsData = await discountService.getAllDiscounts();
      setDiscounts(discountsData);

      // Load order weeks for this order
      const { data: orderWeeks, error: orderWeeksError } = await supabase
        .from('order_weeks')
        .select('*')
        .eq('order_id', order.order_id);

      // Load available discounts
      const discounts = await discountService.getDiscounts();
      const relevantDiscounts = discounts.filter(discount => {
        const name = discount.discount_name;
        return (
          name.includes('Balance') || 
          name.includes('Fitness') || 
          name.includes('Low Carb')
        ) && (
          name.includes('10 platillos') ||
          name.includes('20 platillos') ||
          name.includes('36 platillos') ||
          name.includes('40 platillos')
        );
      });
      setAvailableDiscounts(relevantDiscounts);

      // Load order menu items
      const orderDetails = await orderService.getOrderWithDetails(order.id);
      if (orderDetails) {
        setOrderMenuItems(orderDetails.menuItems || []);
        
        // Calculate and apply discounts
        calculateAndApplyDiscounts(orderDetails.menuItems || [], relevantDiscounts);
      }
    } catch (err) {
      console.error('Error loading discounts and order items:', err);
    }
  };

  // Calculate dishes per plan type
  const calculateDishesPerPlan = (menuItems: any[]): Record<string, number> => {
    const planCounts: Record<string, number> = {};
    
    menuItems.forEach(item => {
      if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
        const planName = item.meal_plan_name || 'Unknown Plan';
        planCounts[planName] = (planCounts[planName] || 0) + (item.quantity || 0);
      }
    });
    
    return planCounts;
  };

  // Get applicable discount for a specific plan and dish count
  const getApplicableDiscountForPlan = (mealPlansId: string, dishCount: number): Discount | null => {
    // Filter discounts for this meal plan
    const planDiscounts = availableDiscounts.filter(d => d.meal_plans_id === mealPlansId);

    // Find discounts where dishCount meets the threshold
    const applicableDiscounts = planDiscounts.filter(d => dishCount >= d.threshold);

    // Return the discount with the highest threshold (best discount)
    if (applicableDiscounts.length === 0) return null;

    return applicableDiscounts.reduce((best, current) =>
      current.threshold > best.threshold ? current : best
    );
  };

  // Calculate and apply all applicable discounts
  const calculateAndApplyDiscounts = (menuItems: any[], discounts: Discount[]) => {
    const dishesPerPlan = calculateDishesPerPlan(menuItems);
    const applicableDiscounts: Discount[] = [];
    let totalDiscountAmountCalculated = 0;

    // Check each plan for applicable discounts
    Object.entries(dishesPerPlan).forEach(([planName, dishCount]) => {
      // Find the meal_plans_id for this plan name
      const planItem = menuItems.find(item => (item.meal_plan_name || 'Unknown Plan') === planName);
      if (!planItem || !planItem.meal_plans_id) return;

      const discount = getApplicableDiscountForPlan(planItem.meal_plans_id, dishCount);
      if (discount) {
        applicableDiscounts.push(discount);

        // Calculate discount amount for this plan
        const planItemsTotal = menuItems
          .filter(item =>
            BILLABLE_MEAL_TYPES.includes(item.meal_type as any) &&
            item.meal_plans_id === planItem.meal_plans_id
          )
          .reduce((total, item) => total + ((item.meal_plan_price || 0) * (item.quantity || 0)), 0);

        const planDiscountAmount = planItemsTotal * (discount.discount_percentage / 100);
        totalDiscountAmountCalculated += planDiscountAmount;
      }
    });

    setAppliedDiscounts(applicableDiscounts);
    setTotalDiscountAmount(totalDiscountAmountCalculated);
  };

  const handleLogoError = () => {
    setLogoError(true);
  };

  const handleLogoLoad = () => {
    setLogoError(false);
  };

  const loadInvoice = async () => {
    if (!order) return;

    try {
      setLoading(true);
      setError(null);
      const invoiceData = await invoiceService.getInvoiceByOrderId(order.order_id);
      setInvoice(invoiceData);
    } catch (err) {
      console.error('Error loading invoice:', err);
      setError('Error al cargar la factura');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  };

  const formatDate = (dateString: string) => {
    // Parse date string directly to avoid timezone conversion
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'paid':
        return 'bg-success-100 text-success-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft':
        return 'Borrador';
      case 'paid':
        return 'Pagada';
      case 'cancelled':
        return 'Cancelada';
      default:
        return status;
    }
  };

  const handlePrint = () => {
    // Print functionality removed
    console.log('Print functionality has been removed from the application');
  };

  const handleDownload = async () => {
    if (!invoice) return;

    try {
      // Ensure all images are loaded before generating PDF
      const images = document.querySelectorAll('.invoice-content img');
      await Promise.all(Array.from(images).map(img => {
        return new Promise((resolve) => {
          if ((img as HTMLImageElement).complete) {
            resolve(true);
          } else {
            img.addEventListener('load', () => resolve(true));
            img.addEventListener('error', () => resolve(true));
          }
        });
      }));

      // Get the invoice content element
      const invoiceElement = document.querySelector('.invoice-content');
      
      if (!invoiceElement) {
        console.error('Invoice content not found');
        return;
      }

      // Configure PDF options
      const options = {
        margin: [10, 10, 10, 10],
        filename: `ticket-${invoice.invoice_number}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2,
          useCORS: true,
          letterRendering: true,
          allowTaint: true,
          logging: false,
          width: 800,
          height: 1200
        },
        jsPDF: { 
          unit: 'mm', 
          format: 'a4', 
          orientation: 'portrait' 
        }
      };

      // Generate and download PDF
      await (window as any).html2pdf().set(options).from(invoiceElement).save();
    } catch (error) {
      console.error('Error downloading invoice:', error);
      
      // Show error notification
      const notification = document.createElement('div');
      notification.textContent = 'Error al generar el PDF. Inténtalo de nuevo.';
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 9999;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      `;
      document.body.appendChild(notification);
      
      setTimeout(() => {
        if (document.body.contains(notification)) {
          document.body.removeChild(notification);
        }
      }, 3000);
    }
  };

  const handleCopyPayPalLink = async () => {
    if (!invoice || !invoice.recipient_view_url || invoice.recipient_view_url.trim() === '') {
      return;
    }

    try {
      await navigator.clipboard.writeText(invoice.recipient_view_url);
      setCopySuccess(true);

      setTimeout(() => {
        setCopySuccess(false);
      }, 2000);
    } catch (error) {
      console.error('Error copying PayPal link:', error);
    }
  };

  const handleShare = async () => {
    if (!invoice) return;

    const shareData = {
      title: `Ticket de Venta - ${invoice.invoice_number}`,
      text: `Ticket de venta para ${invoice.customer_name}\nTotal: ${formatCurrency(invoice.total_amount)}\nFecha: ${formatDate(invoice.invoice_date)}`,
      url: window.location.href
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        const textToShare = `${shareData.title}\n${shareData.text}`;
        await navigator.clipboard.writeText(textToShare);

        // Show a temporary notification
        const notification = document.createElement('div');
        notification.textContent = 'Información copiada al portapapeles';
        notification.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: #10b981;
          color: white;
          padding: 12px 20px;
          border-radius: 8px;
          z-index: 9999;
          font-size: 14px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        document.body.appendChild(notification);

        setTimeout(() => {
          document.body.removeChild(notification);
        }, 3000);
      }
    } catch (error) {
      console.error('Error sharing invoice:', error);
    }
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 font-poppins">
            Ticket de Venta
          </h2>
          <div className="flex items-center space-x-2">
            {invoice && (
              <>
                <button
                  onClick={() => {
                    console.log('[Invoice Modal] Opening PayPal modal');
                    console.log('[Invoice Modal] Invoice data:', invoice);
                    console.log('[Invoice Modal] Order data:', order);
                    console.log('[Invoice Modal] Order menu items:', orderMenuItems);

                    // Validate data before opening modal
                    if (!invoice) {
                      setPaypalError('No hay factura disponible');
                      return;
                    }

                    if (!order) {
                      setPaypalError('No hay datos del pedido disponibles');
                      return;
                    }

                    // Check if order items are loaded
                    if (orderItemsLoading) {
                      setPaypalError('Cargando datos del pedido. Por favor espere...');
                      return;
                    }

                    if (!orderMenuItems || orderMenuItems.length === 0) {
                      console.error('[Invoice Modal] No menu items available for PayPal invoice creation');
                      setPaypalError('No hay artículos en el pedido para crear la factura de PayPal. Por favor, asegúrese de que el pedido tenga platillos.');
                      return;
                    }

                    console.log('[Invoice Modal] All validation passed, opening PayPal modal with', orderMenuItems.length, 'items');
                    setPaypalError(null);
                    setShowPayPalModal(true);
                  }}
                  disabled={loading || orderItemsLoading || !invoice || !order || !orderMenuItems || orderMenuItems.length === 0}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Formatos PayPal"
                >
                  <DollarSign className="w-5 h-5" />
                  <span className="hidden sm:inline">Formatos Paypal</span>
                </button>
                <button
                  onClick={() => setShowCFDIModal(true)}
                  disabled={loading || orderItemsLoading || !invoice || !order}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Generar CFDI 4.0"
                >
                  <FileText className="w-5 h-5" />
                  <span className="hidden sm:inline">
                    {invoice.facturama_cfdi_id && invoice.facturama_cfdi_status !== 'cancelled' ? 'Ver CFDI' : 'CFDI 4.0'}
                  </span>
                </button>
                {invoice.recipient_view_url && invoice.recipient_view_url.trim() !== '' && (
                  <button
                    onClick={handleCopyPayPalLink}
                    className={`${
                      copySuccess ? 'bg-green-100 text-green-600' : 'bg-teal-100 text-teal-600 hover:bg-teal-200'
                    } px-3 py-2 rounded-lg transition-colors flex items-center space-x-2 font-medium`}
                    title="Copiar enlace de PayPal"
                  >
                    {copySuccess ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span className="hidden sm:inline text-sm">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span className="hidden sm:inline text-sm">Copiar Link PayPal</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={handleShare}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Compartir ticket"
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <button
                  onClick={handleDownload}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Descargar PDF"
                >
                  <Download className="w-5 h-5" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* PayPal Error Message */}
          {paypalError && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{paypalError}</span>
            </div>
          )}
          <div className="invoice-content">
          {/* Company Header */}
          <div className="flex items-center space-x-3 mb-8 pb-6 border-b border-gray-200">
            <img 
              src="/logo-hd-rojo.gif"
              alt="Hola Dieta Logo" 
              className="h-12 w-auto"
              onError={(e) => {
                console.error('Invoice logo failed to load:', e);
                // Fallback to text logo
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
            <div className="w-12 h-12 bg-primary-500 rounded-lg items-center justify-center hidden">
              <span className="text-white font-bold text-xl">HD</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 font-poppins">
              Hola Dieta
            </h1>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando factura...</span>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          ) : !invoice ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No se encontró factura
              </h3>
              <p className="text-gray-600">
                No hay una factura generada para este pedido
              </p>
            </div>
          ) : (
            <div>
              {/* Invoice Header */}
              <div className="mb-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">
                      TICKET DE VENTA
                    </h3>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-gray-900">
                        Número: {invoice.invoice_number}
                      </p>
                      <p className="text-lg font-bold text-gray-900">
                        Fecha: {formatDate(invoice.invoice_date)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="bg-primary-100 p-4 rounded-xl">
                      <p className="text-sm text-primary-600 font-medium mb-1">Total</p>
                      <p className="text-3xl font-bold text-primary-900 font-poppins">
                        {formatCurrency(invoice.total_amount)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Información del Cliente
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <span className="font-medium text-gray-900">{invoice.customer_name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <span className="text-gray-600">{invoice.customer_email}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Información del Pedido
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">ID del Pedido:</span>
                      <span className="font-medium text-gray-900">{order.order_id}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Fecha del Pedido:</span>
                      <span className="font-medium text-gray-900">{formatDate(order.order_date)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Invoice Summary */}
              {/* Detailed Line Items */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                  Resumen de Platillos por Semana y Plan
                </h4>

                <div className="space-y-3">
                  {/* Display line items from actual order data */}
                  {generateLineItemsFromOrder().map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200">
                      <div className="flex items-center space-x-3">
                        <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                          <UtensilsCrossed className="w-4 h-4 text-primary-600" />
                        </div>
                        <span className="text-gray-900 font-medium">
                          {item.week_name}, {item.plan_name}, {item.total_dishes} platillo{item.total_dishes !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </div>
                  ))}

                  {/* Subtotal before discounts */}
                  <div className="flex items-center justify-between py-2 font-semibold border-t border-gray-300 mt-2">
                    <span className="text-gray-900">Subtotal (Comidas):</span>
                    <span className="text-gray-900">
                      {formatCurrency(generateLineItemsFromOrder().reduce((total, item) => total + item.subtotal, 0))}
                    </span>
                  </div>

                  {/* Show plan discount if present */}
                  {invoice.plan_discount_amount > 0 && (
                    <div className="flex items-center justify-between py-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="bg-green-100 p-1 rounded-lg flex-shrink-0">
                          <span className="text-green-600 text-xs">%</span>
                        </div>
                        <span className="text-green-800">
                          Descuento del Plan
                        </span>
                      </div>
                      <span className="font-medium text-green-900">
                        -{formatCurrency(invoice.plan_discount_amount)}
                      </span>
                    </div>
                  )}

                  {/* Show coupon discount if present */}
                  {invoice.coupon_discount_amount > 0 && (
                    <div className="flex items-center justify-between py-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="bg-green-100 p-1 rounded-lg flex-shrink-0">
                          <span className="text-green-600 text-xs">🎫</span>
                        </div>
                        <span className="text-green-800">
                          Cupón {couponCode ? `"${couponCode}"` : 'de descuento'}
                        </span>
                      </div>
                      <span className="font-medium text-green-900">
                        -{formatCurrency(invoice.coupon_discount_amount)}
                      </span>
                    </div>
                  )}

                  {/* Show custom discount if present */}
                  {invoice.custom_discount_amount > 0 && (
                    <div className="flex items-center justify-between py-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="bg-yellow-100 p-1 rounded-lg flex-shrink-0">
                          <span className="text-yellow-600 text-xs">$</span>
                        </div>
                        <span className="text-yellow-800">
                          Descuento Personalizado
                        </span>
                      </div>
                      <span className="font-medium text-yellow-900">
                        -{formatCurrency(invoice.custom_discount_amount)}
                      </span>
                    </div>
                  )}

                  {/* Subtotal after discounts (stored in invoice.subtotal) */}
                  {(invoice.plan_discount_amount > 0 || invoice.coupon_discount_amount > 0 || invoice.custom_discount_amount > 0) && (
                    <div className="flex items-center justify-between py-2 font-semibold border-t border-gray-300 mt-2">
                      <span className="text-gray-900">Subtotal después de descuentos:</span>
                      <span className="text-gray-900">
                        {formatCurrency(invoice.subtotal)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Calculator className="w-5 h-5 mr-2" />
                  Detalle Financiero
                </h4>

                <div className="space-y-3">
                  {/* Subtotal Comidas (after discounts) */}
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Subtotal Comidas (después de descuentos):</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(invoice.subtotal)}
                    </span>
                  </div>

                  {/* IVA Items */}
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">IVA Platillos (16%):</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(invoice.tax_amount)}
                    </span>
                  </div>

                  {/* Delivery Fee */}
                  {invoice.delivery_option_price > 0 && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Envío:</span>
                        <span className="font-medium text-gray-900">
                          {formatCurrency(invoice.delivery_option_price)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">IVA envío (16%):</span>
                        <span className="font-medium text-gray-900">
                          {formatCurrency(invoice.delivery_tax_amount || 0)}
                        </span>
                      </div>
                    </>
                  )}

                  {/* Coupon Discount */}
                  {invoice.coupon_discount_amount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">
                        Cupón {couponCode ? `"${couponCode}"` : 'de descuento'}:
                      </span>
                      <span className="font-medium text-green-900">
                        -{formatCurrency(invoice.coupon_discount_amount)}
                      </span>
                    </div>
                  )}

                  {/* Custom Discount */}
                  {invoice.custom_discount_amount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Descuento Personalizado:</span>
                      <span className="font-medium text-yellow-900">
                        -{formatCurrency(invoice.custom_discount_amount)}
                      </span>
                    </div>
                  )}

                  {/* Total Line */}
                  <div className="pt-3 border-t border-gray-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-semibold text-gray-900">
                        Total:
                      </span>
                      <span className="text-xl font-bold text-gray-900">
                        {formatCurrency(invoice.total_amount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-200">
                <p>Ticket generado automáticamente por el sistema Hola Dieta</p>
                <p>Fecha de generación: {formatDate(invoice.created_at)}</p>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* PayPal Invoice Modal */}
      {invoice && order && (
        <PayPalInvoiceModal
          isOpen={showPayPalModal}
          onClose={() => setShowPayPalModal(false)}
          invoice={invoice}
          order={order}
          orderItems={orderMenuItems}
          onInvoiceUpdated={() => {
            loadInvoice();
          }}
        />
      )}

      {/* Facturama CFDI Modal */}
      {invoice && order && (
        <FacturaCFDIModal
          isOpen={showCFDIModal}
          onClose={() => setShowCFDIModal(false)}
          invoice={invoice}
          order={order}
          customer={customer}
          onInvoiceUpdated={() => {
            loadInvoice();
          }}
        />
      )}
    </div>
  );
};

export default InvoiceModal;