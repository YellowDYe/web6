import React from 'react';
import { CreditCard as Edit, Trash2, Eye, FileText, Calendar, ChevronUp, ChevronDown, ChevronsUpDown, User, Mail, ShoppingCart, DollarSign, Check, X, Pencil, Users } from 'lucide-react';
import { OrderWithDetails } from '../../types/order';
import { useAuth } from '../../hooks/useAuth';

type SortField = 'order_customer_name' | 'order_total_price' | 'order_status' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

interface OrderListProps {
  orders: OrderWithDetails[];
  onView: (order: OrderWithDetails) => void;
  onEdit: (order: OrderWithDetails) => void;
  onDelete: (order: OrderWithDetails) => void;
  onInvoice: (order: OrderWithDetails) => void;
  onTogglePayment?: (order: OrderWithDetails, newStatus: 'pending' | 'completed') => Promise<void>;
  onPaymentDateUpdate?: () => Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  onSort?: (field: SortField, direction: SortDirection) => void;
  sortField?: SortField | null;
  sortDirection?: SortDirection;
}

interface SortableHeaderProps {
  field: SortField;
  label: string;
  currentSortField?: SortField | null;
  currentSortDirection?: SortDirection;
  onSort: (field: SortField, direction: SortDirection) => void;
  className?: string;
}

const SortableHeader: React.FC<SortableHeaderProps> = ({
  field,
  label,
  currentSortField,
  currentSortDirection,
  onSort,
  className = ''
}) => {
  const isActive = currentSortField === field;
  
  const handleClick = () => {
    if (isActive) {
      // Toggle direction if same field
      const newDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      onSort(field, newDirection);
    } else {
      // Start with ascending if different field
      onSort(field, 'asc');
    }
  };

  const getSortIcon = () => {
    if (!isActive) {
      return <ChevronsUpDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />;
    }
    
    return currentSortDirection === 'asc' 
      ? <ChevronUp className="w-4 h-4 text-primary-600" />
      : <ChevronDown className="w-4 h-4 text-primary-600" />;
  };

  return (
    <button
      onClick={handleClick}
      className={`group flex items-center space-x-2 text-left font-medium text-gray-700 hover:text-gray-900 transition-colors ${className}`}
      title={`Sort by ${label}`}
      aria-label={`Sort by ${label} ${isActive ? (currentSortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
    >
      <span>{label}</span>
      {getSortIcon()}
    </button>
  );
};

const OrderList: React.FC<OrderListProps> = ({
  orders,
  onView,
  onEdit,
  onDelete,
  onInvoice,
  onTogglePayment,
  onPaymentDateUpdate,
  loading = false,
  disabled = false,
  onSort,
  sortField,
  sortDirection
}) => {
  const [updatingOrders, setUpdatingOrders] = React.useState<Set<string>>(new Set());
  const [editingPaymentDate, setEditingPaymentDate] = React.useState<string | null>(null);
  const [tempPaymentDate, setTempPaymentDate] = React.useState<string>('');
  const [savingPaymentDate, setSavingPaymentDate] = React.useState(false);
  const { hasPermission } = useAuth();

  const handlePaymentToggle = async (order: OrderWithDetails) => {
    if (!onTogglePayment) return;

    const newStatus = order.order_status === 'completed' ? 'pending' : 'completed';

    try {
      setUpdatingOrders(prev => new Set(prev).add(order.id));
      // Use orderService.updateOrderStatus which will:
      // 1. Update order status
      // 2. Sync invoice status to 'paid' or 'draft'
      // 3. Set invoice payment_date to today (if marking as paid)
      // 4. Trigger balance recalculation via database triggers
      const { orderService } = await import('../../services/orderService');
      await orderService.updateOrderStatus(order.id, newStatus);

      // Call the parent callback to refresh the list and get updated data
      if (onTogglePayment) {
        await onTogglePayment(order, newStatus);
      }
    } catch (error) {
      console.error('Error updating payment status:', error);
      alert('Error al actualizar el estado de pago. Por favor intente de nuevo.');
    } finally {
      setUpdatingOrders(prev => {
        const newSet = new Set(prev);
        newSet.delete(order.id);
        return newSet;
      });
    }
  };

  const isOrderUpdating = (orderId: string) => updatingOrders.has(orderId);
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    // Parse date string directly to avoid timezone conversion
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleEditPaymentDate = (order: OrderWithDetails) => {
    setEditingPaymentDate(order.id);
    setTempPaymentDate(order.payment_date || '');
  };

  const handleCancelEditPaymentDate = () => {
    setEditingPaymentDate(null);
    setTempPaymentDate('');
  };

  const handleSavePaymentDate = async (order: OrderWithDetails) => {
    if (!tempPaymentDate) {
      handleCancelEditPaymentDate();
      return;
    }

    try {
      setSavingPaymentDate(true);
      const { invoiceService } = await import('../../services/invoiceService');
      const { orderService } = await import('../../services/orderService');

      const invoice = await invoiceService.getInvoiceByOrderId(order.order_id);

      if (invoice) {
        await invoiceService.updateInvoice(invoice.id, {
          payment_date: tempPaymentDate
        });
      }

      handleCancelEditPaymentDate();

      if (onPaymentDateUpdate) {
        await onPaymentDateUpdate();
      }
    } catch (error) {
      console.error('Error updating payment date:', error);
      alert('Error al actualizar la fecha de pago');
    } finally {
      setSavingPaymentDate(false);
    }
  };

  const getEarliestDeliveryDate = (order: OrderWithDetails): string | null => {
    if (!order.delivery_dates || order.delivery_dates.length === 0) {
      return null;
    }
    
    // Find the earliest delivery date
    const sortedDates = order.delivery_dates
      .filter(date => date) // Remove null/undefined dates
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    
    return sortedDates.length > 0 ? sortedDates[0] : null;
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-success-100 text-success-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendiente';
      case 'processing':
        return 'Procesando';
      case 'completed':
        return 'Completado';
      case 'delivered':
        return 'Entregado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    if (onSort) {
      onSort(field, direction);
    }
  };

  const showSortableHeaders = !!onSort;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="animate-pulse">
          {[...Array(5)].map((_, index) => (
            <div key={index} className="border-b border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                    <div className="h-5 bg-gray-200 rounded w-1/3 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingCart className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron pedidos
        </h3>
        <p className="text-gray-600">
          No hay pedidos que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden p-2 sm:p-4 md:p-6 lg:p-8">
      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200">
        <div className="px-2 sm:px-4 md:px-6 py-4">
          <div className="grid grid-cols-14 gap-2 xl:gap-3 text-sm font-medium text-gray-700">
            <div className="col-span-3">
              {showSortableHeaders ? (
                <SortableHeader
                  field="order_customer_name"
                  label="Cliente"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Cliente'
              )}
            </div>
            <div className="col-span-2">
              <span>Semanas</span>
            </div>
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader
                  field="order_status"
                  label="Pago"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Pago'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="order_total_price"
                  label="Total"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Total'
              )}
            </div>
            <div className="col-span-2">
              <span>Fecha Pago</span>
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="created_at"
                  label="Entrega"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Entrega'
              )}
            </div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Order List */}
      <div className="divide-y divide-gray-100 -mx-2 sm:-mx-4 md:-mx-6 lg:-mx-8">
        {orders.map((order) => (
          <div
            key={order.id}
            className="p-2 sm:p-4 md:p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {order.order_customer_name}
                      </h3>
                      {order.invoice_group_id && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700">
                          <Users className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => onView(order)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Ver pedido"
                    aria-label={`Ver pedido ${order.order_id}`}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onInvoice(order)}
                    className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Ver ticket"
                    aria-label={`Ver ticket del pedido ${order.order_id}`}
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onEdit(order)}
                    className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Editar pedido"
                    aria-label={`Editar pedido ${order.order_id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(order)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Eliminar pedido"
                    aria-label={`Eliminar pedido ${order.order_id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="mb-3">
                <div className="flex items-center text-sm text-gray-600 mb-1">
                  <Mail className="w-3 h-3 mr-1" />
                  <span>{order.order_customer_email}</span>
                </div>
                {(() => {
                  const deliveryDate = getEarliestDeliveryDate(order);
                  return deliveryDate && (
                  <div className="flex items-center text-sm text-gray-600 mb-1">
                    <Calendar className="w-3 h-3 mr-1" />
                    <span>Entrega: {formatDate(deliveryDate)}</span>
                  </div>
                  );
                })()}
                <div className="mb-1">
                  {editingPaymentDate === order.id ? (
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                      <input
                        type="date"
                        value={tempPaymentDate}
                        onChange={(e) => setTempPaymentDate(e.target.value)}
                        className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        disabled={savingPaymentDate}
                      />
                      <button
                        onClick={() => handleSavePaymentDate(order)}
                        disabled={savingPaymentDate}
                        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                        title="Guardar"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleCancelEditPaymentDate}
                        disabled={savingPaymentDate}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => hasPermission('orders_edit') && handleEditPaymentDate(order)}
                      className={`flex items-center text-sm ${hasPermission('orders_edit') ? 'cursor-pointer hover:bg-gray-50' : ''} rounded p-1 -ml-1 transition-colors`}
                    >
                      <Calendar className="w-3 h-3 mr-1 flex-shrink-0 text-gray-400" />
                      <span className={order.payment_date ? 'text-success-600 font-medium' : 'text-gray-400 italic'}>
                        Pago: {order.payment_date ? formatDate(order.payment_date) : 'Sin fecha'}
                      </span>
                      {hasPermission('orders_edit') && (
                        <Pencil className="w-3 h-3 ml-1 text-gray-400" />
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">
                    {order.week_names && order.week_names.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {order.week_names.map((weekName, index) => (
                          <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {weekName}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-500 italic">Sin semanas</span>
                    )}
                  </div>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(order.invoice_total_amount ?? order.order_total_price)}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Factura: {order.order_invoice_number}</span>
                <span>Creado: {formatDate(order.created_at)}</span>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-14 gap-2 xl:gap-3 items-center">
                {/* Customer Column */}
                <div className="col-span-3 min-w-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base xl:text-lg font-semibold text-gray-900 truncate">
                        {order.order_customer_name}
                      </h3>
                      {order.invoice_group_id && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700" title="Pedido familiar agrupado">
                          <Users className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                      {order.order_customer_email}
                    </p>
                  </div>
                </div>

                {/* Weeks Column */}
                <div className="col-span-2 min-w-0">
                  {order.week_names && order.week_names.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {order.week_names.slice(0, 2).map((weekName, index) => (
                        <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {weekName}
                        </span>
                      ))}
                      {order.week_names.length > 2 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                          +{order.week_names.length - 2}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500 italic">Sin semanas</span>
                  )}
                </div>

                {/* Payment Status Column */}
                <div className="col-span-1 flex items-center justify-center">
                  <button
                    onClick={() => handlePaymentToggle(order)}
                    disabled={isOrderUpdating(order.id) || loading}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                      order.order_status === 'completed' ? 'bg-emerald-600' : 'bg-gray-300'
                    }`}
                    title={order.order_status === 'completed' ? 'Marcar como pendiente' : 'Marcar como pagado'}
                  >
                    {isOrderUpdating(order.id) ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          order.order_status === 'completed' ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    )}
                  </button>
                </div>

                {/* Total Column */}
                <div className="col-span-2 min-w-0">
                  <p className="text-base xl:text-lg font-semibold text-gray-900 truncate">
                    {formatCurrency(order.invoice_total_amount ?? order.order_total_price)}
                  </p>
                </div>

                {/* Payment Date Column */}
                <div className="col-span-2 min-w-0">
                  {editingPaymentDate === order.id ? (
                    <div className="flex items-center space-x-1">
                      <input
                        type="date"
                        value={tempPaymentDate}
                        onChange={(e) => setTempPaymentDate(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        disabled={savingPaymentDate}
                      />
                      <button
                        onClick={() => handleSavePaymentDate(order)}
                        disabled={savingPaymentDate}
                        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                        title="Guardar"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleCancelEditPaymentDate}
                        disabled={savingPaymentDate}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => hasPermission('orders_edit') && handleEditPaymentDate(order)}
                      className={`flex items-center text-sm ${hasPermission('orders_edit') ? 'cursor-pointer hover:bg-gray-50' : ''} rounded p-1 transition-colors group`}
                    >
                      <Calendar className="w-4 h-4 mr-1 flex-shrink-0 text-gray-400" />
                      <span className={order.payment_date ? 'text-success-600 font-medium' : 'text-gray-400 italic'}>
                        {order.payment_date ? formatDate(order.payment_date) : 'Sin fecha'}
                      </span>
                      {hasPermission('orders_edit') && (
                        <Pencil className="w-3 h-3 ml-1 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  )}
                </div>

                {/* Delivery Date Column */}
                <div className="col-span-2 min-w-0">
                  {(() => {
                    const deliveryDate = getEarliestDeliveryDate(order);
                    return (
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="w-4 h-4 mr-1 flex-shrink-0" />
                        <span className="truncate">
                          {deliveryDate ? formatDate(deliveryDate) : 'Sin fecha'}
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* Actions Column */}
                <div className="col-span-2 xl:col-span-2">
                  <div className="flex justify-end space-x-1 xl:space-x-2">
                    <button
                      onClick={() => onView(order)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Ver pedido"
                      aria-label={`Ver pedido ${order.order_id}`}
                    >
                      <Eye className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                    <button
                      onClick={() => onInvoice(order)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="Ver ticket"
                      aria-label={`Ver ticket del pedido ${order.order_id}`}
                    >
                      <FileText className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                    {hasPermission('orders_edit') && (
                      <button
                        onClick={() => onEdit(order)}
                        className="p-1.5 xl:p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Editar pedido"
                        aria-label={`Editar pedido ${order.order_id}`}
                      >
                        <Edit className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                      </button>
                    )}
                    {hasPermission('orders_delete') && (
                      <button
                        onClick={() => onDelete(order)}
                        className="p-1.5 xl:p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar pedido"
                        aria-label={`Eliminar pedido ${order.order_id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrderList;