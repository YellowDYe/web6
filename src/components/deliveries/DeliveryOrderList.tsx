import React from 'react';
import { MapPin, Phone, FileText, Calendar, UserPlus, User, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';

type SortField = 'order_customer_name' | 'customer_colonia' | 'delivery_date' | 'order_total_price' | 'driver_name';
type SortDirection = 'asc' | 'desc' | null;

interface DeliveryOrderListProps {
  orders: DeliveryOrder[];
  selectedOrderIds: string[];
  onSelectOrder: (orderId: string, isSelected: boolean) => void;
  onSelectAllOrders: (isSelected: boolean) => void;
  onAssignDriver: (order: DeliveryOrder) => void;
  onSort?: (field: SortField, direction: SortDirection) => void;
  sortField?: SortField | null;
  sortDirection?: SortDirection;
  loading?: boolean;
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
      const newDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      onSort(field, newDirection);
    } else {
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

const DeliveryOrderList: React.FC<DeliveryOrderListProps> = ({
  orders,
  selectedOrderIds,
  onSelectOrder,
  onSelectAllOrders,
  onAssignDriver,
  onSort,
  sortField,
  sortDirection,
  loading = false
}) => {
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

  const getCompleteAddress = (order: DeliveryOrder) => {
    const parts = [
      order.customer_street,
      order.customer_street_number,
      order.customer_interior_number && `Int. ${order.customer_interior_number}`,
      order.customer_colonia,
      order.customer_delegacion,
      order.customer_postal_code
    ].filter(Boolean);
    
    return parts.join(', ');
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    if (onSort) {
      onSort(field, direction);
    }
  };

  const showSortableHeaders = !!onSort;
  const isAllSelected = orders.length > 0 && selectedOrderIds.length === orders.length;
  const isPartiallySelected = selectedOrderIds.length > 0 && selectedOrderIds.length < orders.length;
  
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
          <MapPin className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No hay entregas programadas
        </h3>
        <p className="text-gray-600">
          No se encontraron pedidos para las fechas seleccionadas
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-1">
              {/* Select All Checkbox */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = isPartiallySelected;
                  }}
                  onChange={(e) => onSelectAllOrders(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="col-span-2">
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
            <div className="col-span-3">
              {showSortableHeaders ? (
                <SortableHeader
                  field="customer_colonia"
                  label="Dirección"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Dirección'
              )}
            </div>
            <div className="col-span-2">Teléfono</div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="delivery_date"
                  label="Fecha Entrega"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Fecha Entrega'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="driver_name"
                  label="Repartidor"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Repartidor'
              )}
            </div>
          </div>
        </div>
      </div>


      {/* Order List */}
      <div className="divide-y divide-gray-100">
        {orders.map((order) => (
          <div
            key={order.id}
            className="p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={selectedOrderIds.includes(order.order_id)}
                    onChange={(e) => onSelectOrder(order.order_id, e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {order.order_customer_name}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  {order.driver_name ? (
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-primary-600" />
                      <span className="text-sm font-medium text-gray-900">
                        {order.driver_name}
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => onAssignDriver(order)}
                      className="bg-primary-500 hover:bg-primary-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Asignar</span>
                    </button>
                  )}
                </div>
              </div>
              
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="w-3 h-3 mr-2 flex-shrink-0" />
                      <span>{order.customer_phone}</span>
                    </div>
                    <div className="flex items-start text-sm text-gray-600">
                      <MapPin className="w-3 h-3 mr-2 mt-0.5 flex-shrink-0" />
                      <span>{getCompleteAddress(order)}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-3 h-3 mr-2 flex-shrink-0" />
                      <div>
                        {order.week_delivery_dates && order.week_delivery_dates.length > 0 ? (
                          <div>
                            <span>Entregas: </span>
                            {order.week_delivery_dates.map((date, index) => (
                              <span key={index}>
                                {formatDate(date)}
                                {index < order.week_delivery_dates!.length - 1 && ', '}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span>Entrega: {formatDate(order.delivery_date || order.order_date)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Delivery Instructions */}
                  {order.customer_delivery_instructions && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                      <div className="flex items-start space-x-2">
                        <FileText className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-blue-800 mb-1">
                            Instrucciones de Entrega:
                          </p>
                          <p className="text-sm text-blue-700">
                            {order.customer_delivery_instructions}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-4 items-center">
                {/* Selection Column */}
                <div className="col-span-1">
                  <input
                    type="checkbox"
                    checked={selectedOrderIds.includes(order.order_id)}
                    onChange={(e) => onSelectOrder(order.order_id, e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                </div>

                {/* Customer Column */}
                <div className="col-span-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {order.order_customer_name}
                    </h3>
                  </div>
                </div>

                {/* Address Column */}
                <div className="col-span-3">
                  <div className="space-y-1">
                    <div className="flex items-start text-sm text-gray-900">
                      <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-gray-400" />
                      <span>{getCompleteAddress(order)}</span>
                    </div>
                  </div>
                </div>

                {/* Phone Column */}
                <div className="col-span-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="w-4 h-4 mr-2 text-gray-400" />
                    <span>{order.customer_phone}</span>
                  </div>
                </div>

                {/* Delivery Date Column */}
                <div className="col-span-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                    <div>
                      {order.week_delivery_dates && order.week_delivery_dates.length > 0 ? (
                        <div className="space-y-1">
                          {order.week_delivery_dates.slice(0, 2).map((date, index) => (
                            <div key={index}>
                              {formatDate(date)}
                            </div>
                          ))}
                          {order.week_delivery_dates.length > 2 && (
                            <div className="text-xs text-gray-500">
                              +{order.week_delivery_dates.length - 2} más
                            </div>
                          )}
                        </div>
                      ) : (
                        <span>{formatDate(order.delivery_date || order.order_date)}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Driver Column */}
                <div className="col-span-2">
                  {order.driver_name ? (
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-primary-600" />
                      <span className="text-sm font-medium text-gray-900 truncate">
                        {order.driver_name}
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => onAssignDriver(order)}
                      className="bg-primary-500 hover:bg-primary-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Asignar</span>
                    </button>
                  )}
                </div>
              </div>
              
              {/* Delivery Instructions Row (Desktop) */}
              {order.customer_delivery_instructions && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <FileText className="w-3 h-3 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-medium text-blue-800 mb-1">
                          Instrucciones de Entrega:
                        </p>
                        <p className="text-xs text-blue-700 leading-relaxed">
                          {order.customer_delivery_instructions}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DeliveryOrderList;