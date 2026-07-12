import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { User, UserX, Package, Download, RefreshCw, Loader as Loader2, CircleCheck as CheckCircle2, Circle } from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';
import { DeliveryDriver } from '../../types/deliveryDriver';
import { ShipdayOrderStatus } from '../../types/shipday';
import { TrackingOrderStatus } from '../../services/deliveryTrackingRoutesService';
import SortableOrderCard from './SortableOrderCard';

interface DroppableDriverListProps {
  driver: DeliveryDriver | null;
  orders: DeliveryOrder[];
  isUnassigned?: boolean;
  selectedDate: string;
  shipdayStatusMap?: Map<string, ShipdayOrderStatus>;
  shipdayConfigured?: boolean;
  onSyncShipday?: () => void;
  isSyncingShipday?: boolean;
  customTimeFrames?: { [orderId: string]: { start: string; end: string } };
  onTimeFrameChange?: (orderId: string, start: string, end: string, driverOrders: DeliveryOrder[]) => void;
  trackingStatusMap?: Map<string, TrackingOrderStatus>;
}

const DroppableDriverList: React.FC<DroppableDriverListProps> = ({
  driver,
  orders,
  isUnassigned = false,
  selectedDate,
  shipdayStatusMap,
  shipdayConfigured = false,
  onSyncShipday,
  isSyncingShipday = false,
  customTimeFrames,
  onTimeFrameChange,
  trackingStatusMap
}) => {
  const droppableId = isUnassigned ? 'unassigned' : driver?.driver_id || 'unknown';
  
  const { isOver, setNodeRef } = useDroppable({
    id: droppableId,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const calculateTotalValue = () => {
    return orders.reduce((total, order) => total + order.order_total_price, 0);
  };

  const getDriverDisplayName = () => {
    if (isUnassigned) return 'Sin Asignar';
    return driver?.driver_name || 'Repartidor Desconocido';
  };

  const getDriverIcon = () => {
    if (isUnassigned) {
      return <UserX className="w-5 h-5 text-gray-600" />;
    }
    return <User className="w-5 h-5 text-primary-600" />;
  };

  const getHeaderColor = () => {
    if (isUnassigned) {
      return 'bg-gray-100 border-gray-200';
    }
    return isOver ? 'bg-primary-100 border-primary-300' : 'bg-primary-50 border-primary-200';
  };

  const getListColor = () => {
    if (isUnassigned) {
      return isOver ? 'bg-gray-100 border-gray-300' : 'bg-gray-50 border-gray-200';
    }
    return isOver ? 'bg-primary-50 border-primary-300' : 'bg-white border-gray-200';
  };

  const getShipdayStats = () => {
    if (!shipdayConfigured || !shipdayStatusMap || orders.length === 0) return null;
    const submitted = orders.filter(o => shipdayStatusMap.get(o.order_id)?.is_submitted).length;
    const assigned = orders.filter(o => shipdayStatusMap.get(o.order_id)?.carrier_assigned).length;
    return { submitted, assigned, total: orders.length };
  };

  // CSV Export functionality
  const handleExportCSV = () => {
    if (!orders || orders.length === 0) {
      alert('No hay pedidos disponibles para exportar');
      return;
    }

    try {
      // Create CSV content
      const csvContent = createCSVContent();
      
      // Add UTF-8 BOM for proper encoding
      const utf8BOM = '\uFEFF';
      const csvWithBOM = utf8BOM + csvContent;
      
      // Create and trigger download
      const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        // Generate filename with driver name and date
        const driverName = getDriverDisplayName().replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `ruta_${driverName}_${selectedDate}.csv`;
        link.setAttribute('download', filename);
        
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up the URL object
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Error al exportar los datos. Por favor, inténtalo de nuevo.');
    }
  };

  const createCSVContent = (): string => {
    // CSV Headers
    const headers = [
      'ID Pedido',
      'Cliente',
      'Email',
      'Teléfono',
      'Dirección Completa',
      'Colonia',
      'Delegación',
      'Código Postal',
      'Instrucciones de Entrega',
      'Fecha de Entrega',
      'Repartidor',
      'Total',
      'Estado',
      'Secuencia de Ruta'
    ];

    // Helper function to escape CSV values
    const escapeCSV = (value: string | number | null | undefined): string => {
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      // Escape quotes and wrap in quotes if contains comma, quote, or newline
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    // Helper function to format currency for CSV
    const formatCurrencyForCSV = (amount: number): string => {
      return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
      }).format(amount);
    };

    // Helper function to format date for CSV
    const formatDateForCSV = (dateString: string): string => {
      const [year, month, day] = dateString.split('T')[0].split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      return date.toLocaleDateString('es-ES');
    };

    // Helper function to get complete address
    const getCompleteAddressForCSV = (order: DeliveryOrder): string => {
      const parts = [
        order.customer_street,
        order.customer_street_number,
        order.customer_interior_number && `Int. ${order.customer_interior_number}`
      ].filter(Boolean);
      
      return parts.join(', ');
    };

    // Helper function to get delivery dates
    const getDeliveryDatesForCSV = (order: DeliveryOrder): string => {
      if (order.week_delivery_dates && order.week_delivery_dates.length > 0) {
        return order.week_delivery_dates.map(date => formatDateForCSV(date)).join('; ');
      }
      return formatDateForCSV(order.delivery_date || order.order_date);
    };

    // Helper function to get status label
    const getStatusLabelForCSV = (status: string): string => {
      switch (status) {
        case 'pending': return 'Pendiente';
        case 'processing': return 'Procesando';
        case 'completed': return 'Completado';
        case 'delivered': return 'Entregado';
        case 'cancelled': return 'Cancelado';
        default: return status;
      }
    };

    // Create CSV rows
    const rows = orders.map((order, index) => [
      escapeCSV(order.order_id),
      escapeCSV(order.order_customer_name),
      escapeCSV(order.order_customer_email),
      escapeCSV(order.customer_phone),
      escapeCSV(getCompleteAddressForCSV(order)),
      escapeCSV(order.customer_colonia),
      escapeCSV(order.customer_delegacion),
      escapeCSV(order.customer_postal_code),
      escapeCSV(order.customer_delivery_instructions || 'Sin instrucciones'),
      escapeCSV(getDeliveryDatesForCSV(order)),
      escapeCSV(getDriverDisplayName()),
      escapeCSV(formatCurrencyForCSV(order.order_total_price)),
      escapeCSV(getStatusLabelForCSV(order.order_status)),
      escapeCSV(order.route_sequence || index + 1) // Use route_sequence or position in list
    ]);

    // Combine headers and rows
    const csvLines = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ];

    return csvLines.join('\n');
  };
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      {/* Driver Header */}
      <div className={`p-4 border-b transition-colors ${getHeaderColor()}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${isUnassigned ? 'bg-gray-200' : 'bg-primary-100'}`}>
              {getDriverIcon()}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                {getDriverDisplayName()}
              </h3>
              {driver && !isUnassigned && (
                <div className="space-y-1">
                  <p className="text-xs text-gray-600">
                    📞 {driver.driver_phone}
                  </p>
                  <p className="text-xs text-gray-600">
                    ✉️ {driver.driver_email}
                  </p>
                </div>
              )}
            </div>
          </div>
          
          {/* Order Count and Total */}
          <div className="text-right">
            <div className="flex items-center space-x-2 mb-1">
              <Package className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-900">
                {orders.length} pedido{orders.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
        
        {/* Shipday Stats + Action Buttons */}
        {orders.length > 0 && (
          <div className="flex items-center justify-between mt-1">
            {(() => {
              const stats = getShipdayStats();
              if (!stats || isUnassigned) return <div />;
              return (
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-1.5">
                    {stats.submitted > 0 ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-gray-300" />
                    )}
                    <span className="text-xs text-gray-600">
                      <span className="font-medium text-amber-600">{stats.submitted}</span>/{stats.total} en Shipday
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    {stats.assigned > 0 ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-gray-300" />
                    )}
                    <span className="text-xs text-gray-600">
                      <span className="font-medium text-sky-600">{stats.assigned}</span> asignados
                    </span>
                  </div>
                </div>
              );
            })()}
            <div className="flex items-center space-x-2">
              {!isUnassigned && shipdayConfigured && onSyncShipday && (
                <button
                  onClick={onSyncShipday}
                  disabled={isSyncingShipday}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all duration-200 text-xs bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Sincronizar asignaciones con Shipday"
                >
                  {isSyncingShipday ? (
                    <><Loader2 className="w-3 h-3 animate-spin" /><span>Sincronizando...</span></>
                  ) : (
                    <><RefreshCw className="w-3 h-3" /><span>Sincronizar Shipday</span></>
                  )}
                </button>
              )}
              <button
                onClick={handleExportCSV}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all duration-200 text-xs ${
                  isUnassigned
                    ? 'bg-gray-500 hover:bg-gray-600 text-white'
                    : 'bg-primary-500 hover:bg-primary-600 text-white'
                }`}
                title={`Exportar lista de ${getDriverDisplayName()} a CSV`}
              >
                <Download className="w-3 h-3" />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Orders List */}
      <div
        ref={setNodeRef}
        className={`min-h-[200px] p-4 transition-colors ${getListColor()}`}
      >
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-center">
            <div>
              <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">
                {isUnassigned ? 'No hay pedidos sin asignar' : 'No hay pedidos asignados'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Arrastra pedidos aquí para {isUnassigned ? 'desasignar' : 'asignar'}
              </p>
            </div>
          </div>
        ) : (
          <SortableContext items={orders.map(order => order.order_id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {orders.map((order, index) => (
                <SortableOrderCard
                  key={order.order_id}
                  order={order}
                  shipdayStatus={shipdayStatusMap?.get(order.order_id)}
                  trackingStatus={trackingStatusMap?.get(order.order_id)}
                  timeFrameIndex={isUnassigned ? undefined : index}
                  customTimeStart={customTimeFrames?.[order.order_id]?.start}
                  customTimeEnd={customTimeFrames?.[order.order_id]?.end}
                  onTimeFrameChange={
                    !isUnassigned && onTimeFrameChange
                      ? (start, end) => onTimeFrameChange(order.order_id, start, end, orders)
                      : undefined
                  }
                />
              ))}
            </div>
          </SortableContext>
        )}
      </div>
    </div>
  );
};

export default DroppableDriverList;