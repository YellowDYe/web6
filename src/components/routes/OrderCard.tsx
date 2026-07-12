import React from 'react';
import { MapPin, Phone, Clock, Package } from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';
import { ShipdayOrderStatus } from '../../types/shipday';
import { TrackingOrderStatus } from '../../services/deliveryTrackingRoutesService';
import DeliveryTimeFrame from './DeliveryTimeFrame';

interface OrderCardProps {
  order: DeliveryOrder;
  isDragging?: boolean;
  shipdayStatus?: ShipdayOrderStatus;
  trackingStatus?: TrackingOrderStatus;
  timeFrameIndex?: number;
  customTimeStart?: string | null;
  customTimeEnd?: string | null;
  onTimeFrameChange?: (start: string, end: string) => void;
}

const OrderCard: React.FC<OrderCardProps> = ({ order, isDragging = false, shipdayStatus, trackingStatus, timeFrameIndex, customTimeStart, customTimeEnd, onTimeFrameChange }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getCompleteAddress = () => {
    const parts = [
      order.customer_street,
      order.customer_street_number,
      order.customer_interior_number && `Int. ${order.customer_interior_number}`,
      order.customer_colonia
    ].filter(Boolean);

    return parts.join(', ');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed':
        return 'bg-success-100 text-success-800 border-success-200';
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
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

  const getTrackingStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'assigned':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'picked_up':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelled':
        return 'bg-red-50 text-red-600 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTrackingStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendiente';
      case 'assigned':
        return 'Asignado';
      case 'picked_up':
        return 'Recogido';
      case 'in_progress':
        return 'En Camino';
      case 'delivered':
        return 'Entregado';
      case 'failed':
        return 'Fallido';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const renderStatusBadge = () => {
    if (trackingStatus) {
      return (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getTrackingStatusColor(trackingStatus.status)}`}>
          {getTrackingStatusLabel(trackingStatus.status)}
        </span>
      );
    }
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(order.order_status)}`}>
        {getStatusLabel(order.order_status)}
      </span>
    );
  };

  const renderShipdayBadge = () => {
    if (!shipdayStatus) return null;
    if (shipdayStatus.carrier_assigned) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-sky-100 text-sky-700 border border-sky-200">
          SD: Asignado
        </span>
      );
    }
    if (shipdayStatus.is_submitted) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200">
          SD: Sin asignar
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className={`bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-50 rotate-2 scale-105 shadow-lg' : ''
      }`}
    >
      {/* Mobile Layout */}
      <div className="block lg:hidden">
        {/* Order Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2 flex-wrap gap-1">
            <div className="bg-primary-100 p-1.5 rounded-lg">
              <Package className="w-3 h-3 text-primary-600" />
            </div>
            <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
              {order.order_id}
            </span>
            {renderShipdayBadge()}
          </div>
          {renderStatusBadge()}
        </div>

        {/* Delivery Time Frame */}
        {timeFrameIndex !== undefined && (
          <div className="mb-3">
            <DeliveryTimeFrame
              index={timeFrameIndex}
              customStart={customTimeStart}
              customEnd={customTimeEnd}
              onTimeChange={onTimeFrameChange}
            />
          </div>
        )}

        {/* Customer Info */}
        <div className="mb-3">
          <h4 className="font-semibold text-gray-900 text-sm mb-1 truncate">
            {order.order_customer_name}
          </h4>
          <div className="space-y-1">
            <div className="flex items-start text-xs text-gray-600">
              <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
              <span className="line-clamp-2 leading-tight">
                {getCompleteAddress()}
              </span>
            </div>
            <div className="flex items-center text-xs text-gray-600">
              <Phone className="w-3 h-3 mr-1 flex-shrink-0" />
              <span>{order.customer_phone}</span>
            </div>
          </div>
        </div>

        {/* Delivery Instructions */}
        {order.customer_delivery_instructions && (
          <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-1">
              <Clock className="w-3 h-3 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-800 line-clamp-2 leading-tight">
                {order.customer_delivery_instructions}
              </p>
            </div>
          </div>
        )}

        {/* Order Details */}
        <div className="flex items-center justify-between text-xs">
          <div className="text-gray-500">
            {order.weeks_count > 1 ? `${order.weeks_count} semanas` : '1 semana'}
          </div>
        </div>

        {/* Three-dot menu indicator */}
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex items-center justify-center">
            <div className="flex space-x-1">
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden lg:block">
        {/* Order Header with ID and Status */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2 flex-wrap gap-1">
            <div className="bg-primary-100 p-1.5 rounded-lg">
              <Package className="w-3 h-3 text-primary-600" />
            </div>
            <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
              {order.order_id}
            </span>
            {renderShipdayBadge()}
            {timeFrameIndex !== undefined && (
              <DeliveryTimeFrame
                index={timeFrameIndex}
                customStart={customTimeStart}
                customEnd={customTimeEnd}
                onTimeChange={onTimeFrameChange}
              />
            )}
          </div>
          {renderStatusBadge()}
        </div>

        {/* Main Info Row - Columns: Name, Address, Phone */}
        <div className="grid grid-cols-3 gap-4 mb-3">
          {/* Name Column */}
          <div>
            <h4 className="font-semibold text-gray-900 text-sm truncate">
              {order.order_customer_name}
            </h4>
          </div>

          {/* Address Column */}
          <div className="flex items-start text-xs text-gray-600">
            <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
            <span className="line-clamp-2 leading-tight">
              {getCompleteAddress()}
            </span>
          </div>

          {/* Phone Column */}
          <div className="flex items-center text-xs text-gray-600">
            <Phone className="w-3 h-3 mr-1 flex-shrink-0" />
            <span>{order.customer_phone}</span>
          </div>
        </div>

        {/* Delivery Notes Row */}
        {order.customer_delivery_instructions && (
          <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-1">
              <Clock className="w-3 h-3 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-blue-800 mb-1">Notas de entrega:</p>
                <p className="text-xs text-blue-700 leading-tight">
                  {order.customer_delivery_instructions}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Three-dot menu indicator */}
        <div className="pt-2 border-t border-gray-200">
          <div className="flex items-center justify-center">
            <div className="flex space-x-1">
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
