import React, { useState, useEffect } from 'react';
import { X, Send, Trash2, RefreshCw, ExternalLink, CheckCircle, Clock, XCircle, Loader2, AlertCircle, DollarSign, Mail, Calendar, FileText, Bell, Copy, Link as LinkIcon } from 'lucide-react';
import { Invoice } from '../../types/invoice';
import { OrderWithDetails } from '../../types/order';
import { invoiceService } from '../../services/invoiceService';
import { paypalService } from '../../services/paypalService';
import { PayPalInvoiceResponse } from '../../types/paypalConfig';

interface PayPalInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  order: OrderWithDetails | null;
  orderItems: any[];
  onInvoiceUpdated?: () => void;
}

const PayPalInvoiceModal: React.FC<PayPalInvoiceModalProps> = ({
  isOpen,
  onClose,
  invoice,
  order,
  orderItems,
  onInvoiceUpdated
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [paypalInvoice, setPaypalInvoice] = useState<PayPalInvoiceResponse | null>(null);
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showReminderConfirm, setShowReminderConfirm] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    if (isOpen && invoice) {
      loadPayPalInvoice();
    }
  }, [isOpen, invoice]);

  const loadPayPalInvoice = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);

      if (invoice.paypal_invoice_id) {
        console.log('[PayPal Modal] Loading invoice details for ID:', invoice.paypal_invoice_id);

        try {
          const details = await paypalService.getInvoiceDetails(invoice.paypal_invoice_id);
          setPaypalInvoice(details);
          console.log('[PayPal Modal] Successfully loaded invoice details');
        } catch (detailsError: any) {
          console.error('[PayPal Modal] Error loading invoice details:', detailsError);

          if (detailsError.message &&
              (detailsError.message.includes('no existe en PayPal') ||
               detailsError.message.includes('does not exist') ||
               detailsError.message.includes('not found') ||
               detailsError.message.includes('RESOURCE_NOT_FOUND') ||
               detailsError.message.includes('eliminada') ||
               detailsError.message.includes('inválido'))) {

            console.warn('[PayPal Modal] PayPal invoice not found, clearing local reference');
            

            // Clear the invalid PayPal invoice ID from the database
            await invoiceService.updateInvoice(invoice.id, {
              paypal_invoice_id: null,
              paypal_invoice_status: null,
              paypal_sent_at: null,
              paypal_invoice_number: null
            });

            setPaypalInvoice(null);
            setError(null); // Clear error so the create button shows

            if (onInvoiceUpdated) {
              onInvoiceUpdated();
            }
          } else {
            throw detailsError;
          }
        }
      } else {
        setPaypalInvoice(null);
      }
    } catch (err: any) {
      console.error('[PayPal Modal] Error in loadPayPalInvoice:', err);
      setError(err.message || 'Error al cargar la factura de PayPal');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDraft = async () => {
    if (!invoice || !order) {
      setError('Datos de factura o pedido no disponibles');
      return;
    }

    // Validate order items
    if (!orderItems || orderItems.length === 0) {
      setError('No hay artículos en el pedido para crear la factura de PayPal');
      return;
    }

    // Validate customer information
    if (!invoice.customer_email || !invoice.customer_email.includes('@')) {
      setError('El correo electrónico del cliente no es válido');
      return;
    }

    if (!invoice.customer_name || invoice.customer_name.trim().length === 0) {
      setError('El nombre del cliente es requerido');
      return;
    }

    // Validate total amount
    if (invoice.total_amount <= 0) {
      setError('El monto total debe ser mayor a cero');
      return;
    }

    console.log('[PayPal Modal] Creating draft invoice...');
    console.log('[PayPal Modal] Invoice:', invoice.invoice_number);
    console.log('[PayPal Modal] Order:', order.order_id);
    console.log('[PayPal Modal] Order items count:', orderItems.length);
    console.log('[PayPal Modal] Customer:', invoice.customer_name, invoice.customer_email);

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const updatedInvoice = await invoiceService.createPayPalInvoice(
        invoice,
        order,
        orderItems
      );

      console.log('[PayPal Modal] Invoice created successfully:', updatedInvoice.paypal_invoice_id);

      setSuccess('Factura de PayPal creada exitosamente');

      await loadPayPalInvoice();

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('[PayPal Modal] Error creating PayPal draft:', err);
      console.error('[PayPal Modal] Error details:', {
        message: err.message,
        name: err.name,
        stack: err.stack
      });

      let errorMessage = 'Error al crear la factura de PayPal';

      if (err.message) {
        if (err.message.includes('Configuración de PayPal no encontrada')) {
          errorMessage = 'Configuración de PayPal no encontrada. Por favor, configure sus credenciales de PayPal en Admin > Configuración.';
        } else if (err.message.includes('autenticación')) {
          errorMessage = 'Error de autenticación con PayPal. Verifique sus credenciales en Admin > Configuración.';
        } else if (err.message.includes('network') || err.message.includes('timeout')) {
          errorMessage = 'Error de conexión con PayPal. Verifique su conexión a internet e intente nuevamente.';
        } else {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      setShowSendConfirm(false);

      await invoiceService.sendPayPalInvoice(invoice);

      setSuccess('Factura enviada exitosamente al cliente');

      await loadPayPalInvoice();

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('Error sending PayPal invoice:', err);
      setError(err.message || 'Error al enviar la factura');
    } finally {
      setLoading(false);
    }
  };

  const handleSyncStatus = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      await invoiceService.syncPayPalInvoiceStatus(invoice);

      setSuccess('Estado sincronizado correctamente');

      await loadPayPalInvoice();

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('Error syncing status:', err);
      setError(err.message || 'Error al sincronizar el estado');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelInvoice = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      setShowCancelConfirm(false);

      await invoiceService.cancelPayPalInvoice(invoice);

      setSuccess('Factura cancelada exitosamente');

      await loadPayPalInvoice();

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('Error cancelling invoice:', err);
      setError(err.message || 'Error al cancelar la factura');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInvoice = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      setShowDeleteConfirm(false);

      await invoiceService.deletePayPalInvoice(invoice);

      setSuccess('Factura de PayPal eliminada exitosamente');
      setPaypalInvoice(null);

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('Error deleting PayPal invoice:', err);
      setError(err.message || 'Error al eliminar la factura');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReminder = async () => {
    if (!invoice) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      setShowReminderConfirm(false);

      await invoiceService.sendPayPalReminder(invoice);

      setSuccess('Recordatorio enviado exitosamente al cliente');

      if (onInvoiceUpdated) {
        onInvoiceUpdated();
      }
    } catch (err: any) {
      console.error('Error sending reminder:', err);
      setError(err.message || 'Error al enviar el recordatorio');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!invoice?.recipient_view_url) {
      setError('No hay enlace disponible para compartir');
      return;
    }

    try {
      await navigator.clipboard.writeText(invoice.recipient_view_url);
      setCopySuccess(true);
      setSuccess('Enlace copiado al portapapeles');

      setTimeout(() => {
        setCopySuccess(false);
      }, 3000);
    } catch (err) {
      console.error('Error copying to clipboard:', err);
      setError('Error al copiar el enlace');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();

    const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
      draft: { color: 'bg-gray-100 text-gray-800', icon: FileText, label: 'Borrador' },
      sent: { color: 'bg-blue-100 text-blue-800', icon: Send, label: 'Enviada' },
      scheduled: { color: 'bg-purple-100 text-purple-800', icon: Clock, label: 'Programada' },
      paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Pagada' },
      marked_as_paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Marcada como Pagada' },
      cancelled: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Cancelada' },
      refunded: { color: 'bg-orange-100 text-orange-800', icon: RefreshCw, label: 'Reembolsada' }
    };

    const config = statusConfig[statusLower] || statusConfig.draft;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        <Icon className="w-4 h-4" />
        <span>{config.label}</span>
      </span>
    );
  };

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(numAmount));
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const canSend = paypalInvoice && (paypalInvoice.status === 'DRAFT' || paypalInvoice.status === 'SCHEDULED');
  const canCancel = paypalInvoice && (paypalInvoice.status === 'SENT' || paypalInvoice.status === 'SCHEDULED' || paypalInvoice.status === 'PARTIALLY_PAID');
  const canDelete = paypalInvoice;
  const canSendReminder = paypalInvoice && (paypalInvoice.status === 'SENT' || paypalInvoice.status === 'UNPAID' || paypalInvoice.status === 'PARTIALLY_PAID');
  const hasShareLink = invoice?.recipient_view_url && invoice.recipient_view_url.trim() !== '';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 font-poppins">
              Factura PayPal
            </h2>
          </div>
          <div className="flex items-center space-x-2">
            {hasShareLink && (
              <button
                onClick={handleCopyLink}
                disabled={loading}
                className={`${
                  copySuccess ? 'bg-green-500' : 'bg-blue-500 hover:bg-blue-600'
                } text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50`}
              >
                {copySuccess ? <CheckCircle className="w-5 h-5" /> : <LinkIcon className="w-5 h-5" />}
                <span>{copySuccess ? 'Copiado' : 'Compartir Link'}</span>
              </button>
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
          {/* Error Message */}
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando...</span>
            </div>
          ) : !invoice?.paypal_invoice_id ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No hay factura de PayPal
              </h3>
              <p className="text-gray-600 mb-6">
                Crea una factura de PayPal para este pedido
              </p>
              <button
                onClick={handleCreateDraft}
                disabled={loading}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Crear Factura de PayPal
              </button>
            </div>
          ) : paypalInvoice ? (
            <div className="space-y-6">
              {/* Status and Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0">
                <div>
                  {getStatusBadge(paypalInvoice.status)}
                  {invoice.paypal_sent_at && (
                    <p className="text-sm text-gray-600 mt-2">
                      Enviada: {formatDate(invoice.paypal_sent_at)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {canSend && (
                    <button
                      onClick={() => setShowSendConfirm(true)}
                      disabled={loading}
                      className="bg-success-500 hover:bg-success-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>Enviar</span>
                    </button>
                  )}
                  {canSendReminder && (
                    <button
                      onClick={() => setShowReminderConfirm(true)}
                      disabled={loading}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
                    >
                      <Bell className="w-4 h-4" />
                      <span>Recordatorio</span>
                    </button>
                  )}
                  <button
                    onClick={handleSyncStatus}
                    disabled={loading}
                    className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Sincronizar</span>
                  </button>
                  {canCancel && (
                    <button
                      onClick={() => setShowCancelConfirm(true)}
                      disabled={loading}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Cancelar</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={loading}
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Invoice Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Información de la Factura
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Número de Factura:</span>
                      <span className="font-medium text-gray-900">{paypalInvoice.detail.invoice_number}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">ID de PayPal:</span>
                      <span className="font-mono text-xs text-gray-900">{paypalInvoice.id}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Fecha:</span>
                      <span className="font-medium text-gray-900">
                        {formatDate(paypalInvoice.detail.invoice_date || new Date().toISOString())}
                      </span>
                    </div>
                    {paypalInvoice.links && (
                      <div className="pt-2 space-y-2">
                        <a
                          href={paypalInvoice.links.find(l => l.rel === 'payer-view')?.href || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-700 flex items-center space-x-1 text-sm"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Ver en PayPal</span>
                        </a>
                        {hasShareLink && (
                          <div className="flex items-center space-x-2">
                            <LinkIcon className="w-4 h-4 text-gray-500" />
                            <span className="text-xs text-gray-600 truncate max-w-[200px]" title={invoice.recipient_view_url || ''}>
                              {invoice.recipient_view_url}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Información del Cliente
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <span className="text-gray-900">
                        {paypalInvoice.primary_recipients[0]?.billing_info.email_address}
                      </span>
                    </div>
                    {paypalInvoice.primary_recipients[0]?.billing_info.name && (
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-gray-900">
                          {paypalInvoice.primary_recipients[0].billing_info.name.given_name}{' '}
                          {paypalInvoice.primary_recipients[0].billing_info.name.surname}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Amount Details */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                  Detalle del Monto
                </h4>
                <div className="space-y-2">
                  {paypalInvoice.amount.breakdown?.item_total && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Subtotal de Items:</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(paypalInvoice.amount.breakdown.item_total.value)}
                      </span>
                    </div>
                  )}
                  {(() => {
                    const itemDiscount = paypalInvoice.items?.reduce((total, item) => {
                      if (item.discount?.amount?.value) {
                        return total + Math.abs(parseFloat(item.discount.amount.value));
                      }
                      return total;
                    }, 0) || 0;

                    if (itemDiscount > 0) {
                      return (
                        <div className="flex items-center justify-between text-blue-600">
                          <span>- Descuento de Plan:</span>
                          <span className="font-medium">
                            -{formatCurrency(itemDiscount)}
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {paypalInvoice.amount.breakdown?.tax_total && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">+ IVA (Items):</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(
                          parseFloat(paypalInvoice.amount.breakdown.tax_total.value) -
                          (paypalInvoice.amount.breakdown?.shipping?.tax?.amount?.value
                            ? parseFloat(paypalInvoice.amount.breakdown.shipping.tax.amount.value)
                            : 0)
                        )}
                      </span>
                    </div>
                  )}
                  {paypalInvoice.amount.breakdown?.shipping && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">+ Envío:</span>
                        <span className="font-medium text-gray-900">
                          {formatCurrency(paypalInvoice.amount.breakdown.shipping.amount.value)}
                        </span>
                      </div>
                      {paypalInvoice.amount.breakdown.shipping.tax?.amount && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">+ IVA (Envío):</span>
                          <span className="font-medium text-gray-900">
                            {formatCurrency(paypalInvoice.amount.breakdown.shipping.tax.amount.value)}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                  <div className="pt-2 border-t border-gray-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-semibold text-gray-900">Total:</span>
                      <span className="text-xl font-bold text-gray-900">
                        {formatCurrency(paypalInvoice.amount.value)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items */}
              {paypalInvoice.items && paypalInvoice.items.length > 0 && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    Elementos de la Factura
                  </h4>
                  <div className="space-y-2">
                    {paypalInvoice.items.map((item, index) => (
                      <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-0">
                        <div>
                          <p className="font-medium text-gray-900">{item.name}</p>
                          {item.description && (
                            <p className="text-sm text-gray-600">{item.description}</p>
                          )}
                        </div>
                        <span className="font-medium text-gray-900">
                          {formatCurrency(item.unit_amount.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Send Confirmation Dialog */}
        {showSendConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                ¿Enviar Factura?
              </h3>
              <p className="text-gray-600 mb-6">
                La factura será enviada al email del cliente: <strong>{invoice?.customer_email}</strong>
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowSendConfirm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSendInvoice}
                  className="flex-1 bg-success-500 hover:bg-success-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Enviar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Confirmation Dialog */}
        {showCancelConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                ¿Cancelar Factura?
              </h3>
              <p className="text-gray-600 mb-6">
                Esta acción cancelará la factura en PayPal y notificará al cliente.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  No
                </button>
                <button
                  onClick={handleCancelInvoice}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Sí, Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                ¿Eliminar Factura?
              </h3>
              <p className="text-gray-600 mb-6">
                Esta acción eliminará la factura de PayPal. Esta acción no se puede deshacer.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDeleteInvoice}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reminder Confirmation Dialog */}
        {showReminderConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                ¿Enviar Recordatorio?
              </h3>
              <p className="text-gray-600 mb-6">
                Se enviará un recordatorio de pago al email del cliente: <strong>{invoice?.customer_email}</strong>
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowReminderConfirm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSendReminder}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Enviar Recordatorio
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PayPalInvoiceModal;
