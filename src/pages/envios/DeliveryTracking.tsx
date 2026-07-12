import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader as Loader2, CircleAlert as AlertCircle, Calendar, CircleCheck as CheckCircle, Circle as XCircle, Trash2, Upload, RefreshCw, Database } from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';
import { deliveryService } from '../../services/deliveryService';
import { deliveryTrackingService, DeliveryTrackingSubmission } from '../../services/deliveryTrackingService';
import { backfillMissingSubmissions } from '../../utils/holaEntregasBackfill';

interface OrderStatus {
  order: DeliveryOrder;
  submission: DeliveryTrackingSubmission | null;
}

const DeliveryTracking: React.FC = () => {
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    const checkConfig = async () => {
      const configured = await deliveryTrackingService.isConfigured();
      setIsConfigured(configured);
    };
    checkConfig();
  }, []);

  const backfillRan = useRef(false);
  useEffect(() => {
    if (isConfigured && !backfillRan.current) {
      backfillRan.current = true;
      backfillMissingSubmissions().catch(console.error);
    }
  }, [isConfigured]);

  useEffect(() => {
    if (selectedDate) {
      loadOrders();
    }
  }, [selectedDate]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const ordersData = await deliveryService.getOrdersByDeliveryDate(selectedDate);
      setOrders(ordersData);
    } catch (err) {
      console.error('Error loading delivery orders:', err);
      setError('Error al cargar las entregas');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orders.length > 0 && isConfigured) {
      loadOrderStatuses();
    } else {
      setOrderStatuses([]);
    }
  }, [orders, isConfigured]);

  const loadOrderStatuses = async () => {
    try {
      setStatusLoading(true);
      setError(null);

      const submissions = await deliveryTrackingService.getSubmissionsForDate(selectedDate);

      const statuses: OrderStatus[] = orders.map(order => {
        const submission = submissions.find(s => s.order_id === order.order_id) || null;
        return { order, submission };
      });

      setOrderStatuses(statuses);
    } catch (err) {
      console.error('Error loading order statuses:', err);
      setError('Error al cargar el estado de los pedidos');
    } finally {
      setStatusLoading(false);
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

    const ordersToUpload = orderStatuses
      .filter(s => selectedOrderIds.includes(s.order.order_id))
      .filter(s => !s.submission || s.submission.submission_status !== 'success');

    if (ordersToUpload.length === 0) {
      alert('Los pedidos seleccionados ya están marcados como enviados. Usa "Re-enviar" si deseas enviarlos de nuevo.');
      return;
    }

    if (!window.confirm(`Enviar ${ordersToUpload.length} pedido(s) a Hola Entregas?`)) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const result = await deliveryTrackingService.submitOrdersForDate(
        ordersToUpload.map(s => s.order),
        selectedDate
      );

      const message = `Envío completado:\n- Total: ${result.total_orders}\n- Exitosos: ${result.successful_submissions}\n- Fallidos: ${result.failed_submissions}`;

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
    } catch (err) {
      console.error('Error uploading to Hola Entregas:', err);
      setError(err instanceof Error ? err.message : 'Error al enviar pedidos');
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
      `Re-enviar ${selectedOrderIds.length} pedido(s) a Hola Entregas?\n\n` +
      `Los pedidos se actualizarán si ya existen en Hola Entregas (sin crear duplicados).`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const result = await deliveryTrackingService.resubmitOrders(
        selectedOrderIds,
        orders,
        selectedDate
      );

      const message = `Re-envío completado:\n- Total: ${result.total_orders}\n- Exitosos: ${result.successful_submissions}\n- Fallidos: ${result.failed_submissions}`;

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
    } catch (err) {
      console.error('Error resubmitting orders:', err);
      setError(err instanceof Error ? err.message : 'Error al re-enviar pedidos');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRecords = async () => {
    if (selectedOrderIds.length === 0) {
      alert('Por favor, selecciona al menos un pedido');
      return;
    }

    const recordsToDelete = orderStatuses
      .filter(s => selectedOrderIds.includes(s.order.order_id))
      .filter(s => s.submission !== null).length;

    if (recordsToDelete === 0) {
      alert('Los pedidos seleccionados no tienen registros en la base de datos');
      return;
    }

    if (!window.confirm(
      `Eliminar ${recordsToDelete} registro(s) de la base de datos?\n\n` +
      `Esto eliminará los registros locales.\nNO afectará los pedidos en Hola Entregas.`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const deleted = await deliveryTrackingService.forceDeleteAllRecords(selectedOrderIds, selectedDate);

      alert(`Se eliminaron ${deleted} registro(s) de la base de datos`);
      setSelectedOrderIds([]);
      await loadOrderStatuses();
    } catch (err) {
      console.error('Error deleting records:', err);
      setError(err instanceof Error ? err.message : 'Error al eliminar registros');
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
      `Eliminar todos los registros fallidos?\n\n` +
      `Se eliminarán ${failedOrders.length} registro(s) fallido(s) de la base de datos.`
    )) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const deleted = await deliveryTrackingService.cleanupFailedSubmissions(selectedDate);

      alert(`Se eliminaron ${deleted} registro(s) fallido(s)`);
      await loadOrderStatuses();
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

  const summaryStats = {
    total: orderStatuses.length,
    sent: orderStatuses.filter(s => s.submission?.submission_status === 'success').length,
    failed: orderStatuses.filter(s => s.submission?.submission_status === 'failed').length,
    pending: orderStatuses.filter(s => !s.submission || s.submission.submission_status === 'pending').length,
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/envios')}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Control de Envíos"
              title="Volver a Control de Envíos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Hola Entregas
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Gestiona envios a Hola Entregas
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 pb-8">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-amber-100 p-2 rounded-lg">
              <Calendar className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 font-poppins">
              Fecha de Entrega
            </h2>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            disabled={actionLoading}
            className="w-full max-w-xs px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {isConfigured === false && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 flex items-start space-x-3">
            <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900">Hola Entregas no esta configurado</h3>
              <p className="text-sm text-yellow-800 mt-1">
                Por favor, configura Hola Entregas en Administracion &gt; Integraciones para poder gestionar envios.
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600 mx-auto mb-4" />
            <p className="text-gray-600">Cargando entregas...</p>
          </div>
        )}

        {error && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-800">{error}</p>
          </div>
        )}

        {!loading && isConfigured && orders.length > 0 && (
          <>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-amber-900 mb-2">Cómo usar esta pantalla:</h3>
              <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
                <li><strong>Enviar</strong>: Envia pedidos no enviados a Hola Entregas</li>
                <li><strong>Re-enviar</strong>: Borra registros locales y envía de nuevo (puede generar duplicados)</li>
                <li><strong>Eliminar Registros</strong>: Borra registros de la base de datos local</li>
                <li><strong>Limpiar Fallidos</strong>: Elimina todos los intentos fallidos</li>
              </ul>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl shadow p-4">
                <div className="text-2xl font-bold text-gray-900">{summaryStats.total}</div>
                <div className="text-sm text-gray-600">Total Pedidos</div>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-green-500">
                <div className="text-2xl font-bold text-green-900">{summaryStats.sent}</div>
                <div className="text-sm text-green-600">Enviados</div>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-gray-400">
                <div className="text-2xl font-bold text-gray-700">{summaryStats.pending}</div>
                <div className="text-sm text-gray-500">Pendientes</div>
              </div>
              <div className="bg-white rounded-xl shadow p-4 border-l-4 border-red-500">
                <div className="text-2xl font-bold text-red-900">{summaryStats.failed}</div>
                <div className="text-sm text-red-600">Fallidos</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-4">
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleClearAllFailed}
                    disabled={actionLoading || statusLoading}
                    className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Limpiar Fallidos</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleDeleteRecords}
                    disabled={actionLoading || statusLoading || selectedOrderIds.length === 0}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    <span>Eliminar Registros</span>
                  </button>

                  <button
                    onClick={handleUpload}
                    disabled={actionLoading || statusLoading || selectedOrderIds.length === 0}
                    className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    <span>Enviar</span>
                  </button>

                  <button
                    onClick={handleResubmit}
                    disabled={actionLoading || statusLoading || selectedOrderIds.length === 0}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    <span>Re-enviar</span>
                  </button>
                </div>
              </div>

              {selectedOrderIds.length > 0 && (
                <p className="text-sm text-gray-600 mt-3">
                  {selectedOrderIds.length} pedido{selectedOrderIds.length !== 1 ? 's' : ''} seleccionado{selectedOrderIds.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              {statusLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
                  <span className="ml-3 text-gray-600">Verificando estado...</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left">
                          <input
                            type="checkbox"
                            checked={selectedOrderIds.length === orderStatuses.length && orderStatuses.length > 0}
                            onChange={(e) => handleSelectAll(e.target.checked)}
                            disabled={actionLoading}
                            className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                          />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Pedido
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Cliente
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Dirección
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          <div className="flex items-center space-x-1">
                            <Database className="w-4 h-4" />
                            <span>Estado</span>
                          </div>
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
                              className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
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
                            <div className="text-xs text-gray-500">
                              {status.order.customer_phone}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-gray-700 max-w-[200px] truncate" title={`${status.order.customer_street} ${status.order.customer_street_number}, ${status.order.customer_colonia}`}>
                              {status.order.customer_street} {status.order.customer_street_number}
                            </div>
                            <div className="text-xs text-gray-500">
                              {status.order.customer_colonia}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {getStatusBadge(status)}
                            {status.submission?.error_message && (
                              <div className="text-xs text-red-600 mt-1 max-w-[200px] truncate" title={status.submission.error_message}>
                                {status.submission.error_message}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {!loading && isConfigured && orders.length === 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Sin entregas</h3>
            <p className="text-gray-600">
              No hay entregas programadas para el {new Date(selectedDate + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryTracking;
