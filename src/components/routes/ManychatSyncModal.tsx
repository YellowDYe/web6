import React, { useState } from 'react';
import { X, MessageCircle, Loader as Loader2, CircleCheck as CheckCircle, Circle as XCircle, TriangleAlert as AlertTriangle, Phone, Clock, CalendarDays } from 'lucide-react';

export interface ManychatSyncItem {
  orderId: string;
  customerName: string;
  customerPhone: string;
  formattedPhone: string; // "521" + phone
  deliveryDay: string; // "Domingo", "Lunes", etc.
  horarioEntrega: string; // "7:15 PM - 8:00 PM"
  driverName: string;
}

export interface ManychatSyncResult {
  orderId: string;
  customerName: string;
  status: 'success' | 'not_found' | 'error';
  message: string;
}

interface ManychatSyncModalProps {
  items: ManychatSyncItem[];
  onConfirm: () => void;
  onClose: () => void;
  syncing: boolean;
  results: ManychatSyncResult[] | null;
}

const ManychatSyncModal: React.FC<ManychatSyncModalProps> = ({
  items,
  onConfirm,
  onClose,
  syncing,
  results,
}) => {
  const [showDetails, setShowDetails] = useState(true);

  const successCount = results?.filter(r => r.status === 'success').length ?? 0;
  const notFoundCount = results?.filter(r => r.status === 'not_found').length ?? 0;
  const errorCount = results?.filter(r => r.status === 'error').length ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={!syncing ? onClose : undefined} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {results ? 'Resultados de Sincronizacion' : 'Sincronizar con Manychat'}
              </h2>
              <p className="text-sm text-gray-500">
                {results
                  ? `${successCount} exitoso${successCount !== 1 ? 's' : ''}, ${notFoundCount} no encontrado${notFoundCount !== 1 ? 's' : ''}, ${errorCount} error${errorCount !== 1 ? 'es' : ''}`
                  : `${items.length} contacto${items.length !== 1 ? 's' : ''} a sincronizar`
                }
              </p>
            </div>
          </div>
          {!syncing && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {results ? (
            <div className="space-y-3">
              {/* Summary cards */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-green-700">{successCount}</div>
                  <div className="text-xs text-green-600">Exitosos</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-amber-700">{notFoundCount}</div>
                  <div className="text-xs text-amber-600">No encontrados</div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                  <XCircle className="w-5 h-5 text-red-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-red-700">{errorCount}</div>
                  <div className="text-xs text-red-600">Errores</div>
                </div>
              </div>

              {/* Detail list */}
              {results.map((result) => (
                <div
                  key={result.orderId}
                  className={`flex items-center space-x-3 p-3 rounded-xl border ${
                    result.status === 'success'
                      ? 'bg-green-50 border-green-200'
                      : result.status === 'not_found'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  {result.status === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                  ) : result.status === 'not_found' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-gray-900">{result.customerName}</span>
                    <span className="text-xs text-gray-500 ml-2">{result.message}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Info banner */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                <p className="text-sm text-blue-800">
                  Se buscara cada contacto por el campo personalizado <strong>"Whaphone"</strong> (521 + telefono).
                  Si no se encuentra, se buscara por <strong>Phone Number</strong> del sistema.
                  Se actualizaran los campos: <strong>"Delivery"</strong> y <strong>"Horario Entrega"</strong>.
                </p>
              </div>

              {/* Toggle details */}
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium mb-3"
              >
                {showDetails ? 'Ocultar detalles' : 'Mostrar detalles'}
              </button>

              {showDetails && (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.orderId}
                      className="border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900 text-sm">{item.customerName}</span>
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                          {item.driverName}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div className="flex items-center space-x-1.5 text-gray-600">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          <span>{item.formattedPhone}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-gray-600">
                          <CalendarDays className="w-3.5 h-3.5 text-gray-400" />
                          <span>{item.deliveryDay}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-gray-600">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span>{item.horarioEntrega}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 flex items-center justify-end space-x-3">
          {results ? (
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors"
            >
              Cerrar
            </button>
          ) : (
            <>
              <button
                onClick={onClose}
                disabled={syncing}
                className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={onConfirm}
                disabled={syncing}
                className="flex items-center space-x-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {syncing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sincronizando...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Confirmar y Sincronizar</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManychatSyncModal;
