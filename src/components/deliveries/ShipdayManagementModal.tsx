import React, { useState, useEffect } from 'react';
import {
  X,
  Loader2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Trash2,
  Upload,
  RefreshCw,
  ExternalLink,
  Database,
  Cloud
} from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';
import { ShipdaySubmission } from '../../types/shipday';
import { shipdayService } from '../../services/shipdayService';

interface OrderStatus {
  order: DeliveryOrder;
  submission: ShipdaySubmission | null;
  existsInShipday: boolean;
  shipdayOrderNumber?: string;
}

interface ShipdayManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: DeliveryOrder[];
  deliveryDate: string;
  onSuccess: () => void;
}

const ShipdayManagementModal: React.FC<ShipdayManagementModalProps> = ({
  isOpen,
  onClose,
  orders,
  deliveryDate,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [shipdayOrders, setShipdayOrders] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadOrderStatuses();
    } else {
      setSelectedOrderIds([]);
      setError(null);
    }
  }, [isOpen, orders, deliveryDate]);

  const loadOrderStatuses = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load submissions from database
      const submissions = await shipdayService.getSubmissionsForDate(deliveryDate);

      // Load orders from Shipday
      let shipdayOrdersData: any[] = [];
      try {
        shipdayOrdersData = await shipdayService.getOrdersFromShipday(deliveryDate);
        setShipdayOrders(shipdayOrdersData);
      } catch (err) {
        console.error('Failed to fetch Shipday orders:', err);
        setError('No se pudieron obtener los pedidos de Shipday. Mostrando solo datos locales.');
      }

      // Helper: find an order in a Shipday orders array by numeric order_id
      const findInShipday = (pool: any[], orderId: string) => {
        const orderNumber = orderId.replace(/\D/g, '');
        return pool.find((so: any) => {
          const shipdayNumeric = String(so.orderNumber || '').replace(/\D/g, '');
          return shipdayNumeric !== '' && shipdayNumeric === orderNumber;
        });
      };

      // For orders not found in the date-filtered list, fall back to the full list
      const missingOrders = orders.filter(order => !findInShipday(shipdayOrdersData, order.order_id));
      let allShipdayOrders: any[] = shipdayOrdersData;
      if (missingOrders.length > 0) {
        try {
          allShipdayOrders = await shipdayService.getAllOrdersFromShipday();
        } catch (err) {
          console.error('Failed to fetch full Shipday orders list:', err);
        }
      }

      // Build status for each order
      const statuses: OrderStatus[] = orders.map(order => {
        const submission = submissions.find(s => s.order_id === order.order_id);

        const shipdayOrder = findInShipday(shipdayOrdersData, order.order_id)
          || findInShipday(allShipdayOrders, order.order_id);

        return {
          order,
          submission: submission || null,
          existsInShipday: !!shipdayOrder,
          shipdayOrderNumber: shipdayOrder?.orderNumber || submission?.shipday_order_number
        };
      });

      setOrderStatuses(statuses);
    } catch (err) {
      console.error('Error loading order statuses:', err);
      setError('Error al cargar el estado de los pedidos');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrder = (orderId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedOrderIds(prev => [...prev, orderId]);
    } else {
      setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
    }
  };

  const handleSelectAll = (isSelected: boolean) => {
    if (isSelected) {
      setSelectedOrderIds(orderStatuses.map(s => s.order.order_id));
    } else {
      setSelectedOrderIds([]);
    }
  };

  const handleUpload = async () => {
    if (selectedOrderIds.length === 0) {
      alert('Por favor, selecciona al menos un pedido para enviar');
      return;
    }

    // Get orders that are not already in database as success
    const ordersToUpload = orderStatuses
      .filter(s => selectedOrderIds.includes(s.order.order_id))
      .filter(s => !s.submission || s.submission.submission_status !== 'success');

    if (ordersToUpload.length === 0) {
      alert('Los pedidos seleccionados ya están marcados como enviados. Usa "Re-enviar" si deseas enviarlos de nuevo.');
      return;
    }

    if (!window.confirm(`¿Enviar ${ordersToUpload.length} pedido(s) a Shipday?`)) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const result = await shipdayService.submitOrdersForDate(
        ordersToUpload.map(s => s.order),
        deliveryDate
      );

      const message = `
Envío completado:
- Total: ${result.total_orders}
- Exitosos: ${result.successful_submissions}
- Fallidos: ${result.failed_submissions}
      `.trim();

      if (result.failed_submissions > 0) {
        const failed = result.results
          .filter(r => !r.success)
          .map(r => `- ${r.order_id}: ${r.error_message}`)
          .join('\n');
        alert(`${message}\n\nFallidos:\n${failed}`);
      } else {
        alert(message);
      }

      await loadOrderStatuses();
      onSuccess();
    } catch (err) {
      console.error('Error uploading to Shipday:', err);
      setError(err instanceof Error ? err.message : 'Error al enviar pedidos');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRecords = async () => {
    if (selectedOrderIds.length === 0) {
      alert('Por favor, selecciona al menos un pedido');
      return;
    }

    // Count how many records will be deleted
    const recordsToDelete = orderStatuses
      .filter(s => selectedOrderIds.includes(s.order.order_id))
      .filter(s => s.submission !== null).length;

    if (recordsToDelete === 0) {
      alert('Los pedidos seleccionados no tienen registros en la base de datos');
      return;
    }

    if (!window.confirm(
      `¿Eliminar TODOS los registros (${recordsToDelete} registro(s)) de ${selectedOrderIds.length} pedido(s)?\n\n` +
      `Esto eliminará los registros de la base de datos local.\n` +
      `NO afectará los pedidos en Shipday.\n\n` +
      `Usa esta opción si los pedidos fueron eliminados de Shipday y quieres limpiar la base de datos.`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const deleted = await shipdayService.forceDeleteAllRecords(selectedOrderIds, deliveryDate);

      alert(`Se eliminaron ${deleted} registro(s) de la base de datos`);
      setSelectedOrderIds([]);
      await loadOrderStatuses();
      onSuccess();
    } catch (err) {
      console.error('Error deleting records:', err);
      setError(err instanceof Error ? err.message : 'Error al eliminar registros');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResubmit = async () => {
    if (selectedOrderIds.length === 0) {
      alert('Por favor, selecciona al menos un pedido para re-enviar');
      return;
    }

    if (!window.confirm(
      `¿Re-enviar ${selectedOrderIds.length} pedido(s) a Shipday?\n\n` +
      `Esto hará lo siguiente:\n` +
      `1. Eliminará los registros existentes de la base de datos\n` +
      `2. Enviará los pedidos a Shipday nuevamente\n\n` +
      `IMPORTANTE: Si los pedidos YA EXISTEN en Shipday, se crearán duplicados.\n` +
      `Solo usa esta opción si ya eliminaste los pedidos de Shipday manualmente.`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const result = await shipdayService.resubmitOrders(
        selectedOrderIds,
        orders,
        deliveryDate
      );

      const message = `
Re-envío completado:
- Total: ${result.total_orders}
- Exitosos: ${result.successful_submissions}
- Fallidos: ${result.failed_submissions}
      `.trim();

      if (result.failed_submissions > 0) {
        const failed = result.results
          .filter(r => !r.success)
          .map(r => `- ${r.order_id}: ${r.error_message}`)
          .join('\n');
        alert(`${message}\n\nFallidos:\n${failed}`);
      } else {
        alert(message);
      }

      setSelectedOrderIds([]);
      await loadOrderStatuses();
      onSuccess();
    } catch (err) {
      console.error('Error resubmitting orders:', err);
      setError(err instanceof Error ? err.message : 'Error al re-enviar pedidos');
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearAllFailed = async () => {
    const failedOrders = orderStatuses.filter(s =>
      s.submission && s.submission.submission_status === 'failed'
    );

    if (failedOrders.length === 0) {
      alert('No hay registros fallidos para eliminar');
      return;
    }

    if (!window.confirm(
      `¿Eliminar todos los registros fallidos?\n\n` +
      `Se eliminarán ${failedOrders.length} registro(s) fallido(s) de la base de datos.\n` +
      `Esto limpiará los intentos fallidos pero no afectará los pedidos exitosos.`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const deleted = await shipdayService.cleanupFailedSubmissions(deliveryDate);

      alert(`Se eliminaron ${deleted} registro(s) fallido(s)`);
      await loadOrderStatuses();
      onSuccess();
    } catch (err) {
      console.error('Error clearing failed records:', err);
      setError(err instanceof Error ? err.message : 'Error al eliminar registros fallidos');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    if (status.submission?.submission_status === 'success') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Enviado
        </span>
      );
    }

    if (status.submission?.submission_status === 'failed') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <XCircle className="w-3 h-3 mr-1" />
          Fallido
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        <AlertCircle className="w-3 h-3 mr-1" />
        No enviado
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Gestión de Pedidos en Shipday
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Fecha de entrega: {new Date(deliveryDate).toLocaleDateString('es-ES')}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={actionLoading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Info Box */}
        <div className="mx-6 mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Cómo usar esta pantalla:</h3>
          <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
            <li><strong>Base de Datos</strong>: Muestra el estado del último intento de envío registrado localmente</li>
            <li><strong>Shipday</strong>: Muestra si el pedido existe actualmente en Shipday</li>
            <li><strong>Enviar a Shipday</strong>: Solo para pedidos que NO están marcados como enviados en la base de datos</li>
            <li><strong>Re-enviar</strong>: Borra registros locales y envía de nuevo. ÚSALO SOLO SI BORRASTE LOS PEDIDOS DE SHIPDAY</li>
            <li><strong>Eliminar Registros</strong>: Borra registros de la base de datos. Útil cuando borraste pedidos en Shipday</li>
          </ul>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-yellow-800">{error}</p>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
              <span className="ml-3 text-gray-600">Cargando estado de pedidos...</span>
            </div>
          ) : (
            <>
              {/* Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-gray-900">{orderStatuses.length}</div>
                  <div className="text-sm text-gray-600">Total Pedidos</div>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-green-900">
                    {orderStatuses.filter(s => s.submission?.submission_status === 'success').length}
                  </div>
                  <div className="text-sm text-green-600">En Base de Datos</div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-blue-900">
                    {orderStatuses.filter(s => s.existsInShipday).length}
                  </div>
                  <div className="text-sm text-blue-600">En Shipday</div>
                </div>
                <div className="bg-red-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-red-900">
                    {orderStatuses.filter(s => s.submission?.submission_status === 'failed').length}
                  </div>
                  <div className="text-sm text-red-600">Fallidos</div>
                </div>
              </div>

              {/* Orders Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedOrderIds.length === orderStatuses.length && orderStatuses.length > 0}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          disabled={actionLoading}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Pedido
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cliente
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Database className="w-4 h-4" />
                          <span>Base de Datos</span>
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Cloud className="w-4 h-4" />
                          <span>Shipday</span>
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {orderStatuses.map((status) => (
                      <tr key={status.order.order_id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedOrderIds.includes(status.order.order_id)}
                            onChange={(e) => handleSelectOrder(status.order.order_id, e.target.checked)}
                            disabled={actionLoading}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900">
                            {status.order.order_id}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-gray-900">
                            {status.order.order_customer_name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {getStatusBadge(status)}
                          {status.submission?.error_message && (
                            <div className="text-xs text-red-600 mt-1">
                              {status.submission.error_message}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {status.existsInShipday ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              En Shipday
                            </span>
                          ) : (
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                <XCircle className="w-3 h-3 mr-1" />
                                No encontrado
                              </span>
                              {status.submission?.submission_status === 'success' && (
                                <span className="text-xs text-orange-600">
                                  ⚠️ DB dice "enviado" pero no está en Shipday
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {status.shipdayOrderNumber && (
                            <a
                              href={`https://app.shipday.com/orders/${status.shipdayOrderNumber}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary-600 hover:text-primary-700 text-sm flex items-center space-x-1"
                            >
                              <ExternalLink className="w-4 h-4" />
                              <span>Ver en Shipday</span>
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-200 p-6 bg-gray-50">
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleClearAllFailed}
                disabled={actionLoading || loading}
                className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>Limpiar Fallidos</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleDeleteRecords}
                disabled={actionLoading || loading || selectedOrderIds.length === 0}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Eliminar Registros</span>
              </button>

              <button
                onClick={handleUpload}
                disabled={actionLoading || loading || selectedOrderIds.length === 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Enviar a Shipday</span>
              </button>

              <button
                onClick={handleResubmit}
                disabled={actionLoading || loading || selectedOrderIds.length === 0}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Re-enviar</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShipdayManagementModal;
