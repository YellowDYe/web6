import React, { useState } from 'react';
import { X, UserCheck, Loader2, User, Phone, Mail } from 'lucide-react';
import { DeliveryDriver } from '../../types/deliveryDriver';

interface DriverAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssign: (driverId: string | null) => Promise<void>;
  availableDrivers: DeliveryDriver[];
  selectedOrdersCount: number;
  loading?: boolean;
}

const DriverAssignmentModal: React.FC<DriverAssignmentModalProps> = ({
  isOpen,
  onClose,
  onAssign,
  availableDrivers,
  selectedOrdersCount,
  loading = false
}) => {
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAssign = async () => {
    try {
      setSubmitting(true);
      await onAssign(selectedDriverId);
      onClose();
      setSelectedDriverId(null);
    } catch (error) {
      console.error('Error assigning driver:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async () => {
    try {
      setSubmitting(true);
      await onAssign(null);
      onClose();
      setSelectedDriverId(null);
    } catch (error) {
      console.error('Error unassigning driver:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      onClose();
      setSelectedDriverId(null);
    }
  };

  if (!isOpen) return null;

  // Filter only active drivers
  const activeDrivers = availableDrivers.filter(driver => driver.is_active);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-primary-100 p-2 rounded-lg">
              <UserCheck className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                Asignar Repartidor
              </h2>
              <p className="text-sm text-gray-600">
                {selectedOrdersCount === 1 
                  ? '1 pedido seleccionado'
                  : `${selectedOrdersCount} pedidos seleccionados`
                }
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Cerrar modal"
            disabled={submitting}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando repartidores...</span>
            </div>
          ) : activeDrivers.length === 0 ? (
            <div className="text-center py-8">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No hay repartidores disponibles
              </h3>
              <p className="text-gray-600">
                No hay repartidores activos para asignar a los pedidos
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Seleccionar Repartidor
              </h3>

              {/* Unassign Option */}
              <div className="border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="driver"
                    value=""
                    checked={selectedDriverId === null}
                    onChange={() => setSelectedDriverId(null)}
                    className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                    disabled={submitting}
                  />
                  <div className="flex items-center space-x-3">
                    <div className="bg-gray-100 p-2 rounded-lg">
                      <X className="w-4 h-4 text-gray-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">
                        Sin asignar
                      </h4>
                      <p className="text-sm text-gray-600">
                        Quitar asignación de repartidor
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              {/* Driver Options */}
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {activeDrivers.map((driver) => (
                  <div
                    key={driver.id}
                    className="border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors"
                  >
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="radio"
                        name="driver"
                        value={driver.driver_id}
                        checked={selectedDriverId === driver.driver_id}
                        onChange={() => setSelectedDriverId(driver.driver_id)}
                        className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                        disabled={submitting}
                      />
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="bg-primary-100 p-2 rounded-lg">
                          <User className="w-4 h-4 text-primary-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-medium text-gray-900 truncate">
                              {driver.driver_name}
                            </h4>
                            <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                              {driver.driver_id}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center text-xs text-gray-600">
                              <Phone className="w-3 h-3 mr-1" />
                              <span className="truncate">{driver.driver_phone}</span>
                            </div>
                            <div className="flex items-center text-xs text-gray-600">
                              <Mail className="w-3 h-3 mr-1" />
                              <span className="truncate">{driver.driver_email}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {!loading && activeDrivers.length > 0 && (
            <div className="flex space-x-4 pt-6 border-t border-gray-200 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                onClick={selectedDriverId === null ? handleUnassign : handleAssign}
                disabled={submitting}
                className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {selectedDriverId === null ? 'Desasignando...' : 'Asignando...'}
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 mr-2" />
                    {selectedDriverId === null ? 'Desasignar' : 'Asignar Repartidor'}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverAssignmentModal;