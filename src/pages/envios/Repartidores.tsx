import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle,
  XCircle,
  Phone,
  Mail,
  Truck,
  Edit3,
  Trash2,
  Users,
  Download,
  Hash,
  X
} from 'lucide-react';
import { DeliveryDriver, CreateDeliveryDriverData } from '../../types/deliveryDriver';
import { ShipdayCarrier } from '../../types/shipday';
import { deliveryDriverService } from '../../services/deliveryDriverService';
import { shipdayService } from '../../services/shipdayService';
import DriverForm from '../../components/deliveryDrivers/DriverForm';
import DeleteConfirmDialog from '../../components/deliveryDrivers/DeleteConfirmDialog';

const Repartidores: React.FC = () => {
  const navigate = useNavigate();

  const [carriers, setCarriers] = useState<ShipdayCarrier[]>([]);
  const [localDrivers, setLocalDrivers] = useState<DeliveryDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [shipdayConfigured, setShipdayConfigured] = useState<boolean | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<DeliveryDriver | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState<DeliveryDriver | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);

  const [importingCarrierId, setImportingCarrierId] = useState<number | null>(null);

  const [carrierNumberModal, setCarrierNumberModal] = useState<{ driver: DeliveryDriver } | null>(null);
  const [carrierNumberInput, setCarrierNumberInput] = useState('');
  const [carrierNumberLoading, setCarrierNumberLoading] = useState(false);
  const carrierNumberInputRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState('');

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const checkConfig = async () => {
    try {
      const configured = await shipdayService.isConfigured();
      setShipdayConfigured(configured);
      return configured;
    } catch {
      setShipdayConfigured(false);
      return false;
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const configured = await checkConfig();
      const [driversData] = await Promise.all([deliveryDriverService.getDrivers()]);
      setLocalDrivers(driversData);

      if (configured) {
        try {
          const carriersData = await shipdayService.getCarriers();
          setCarriers(carriersData);
        } catch {
          setCarriers([]);
        }
      }
    } catch (err) {
      setError('Error al cargar los datos. Intenta de nuevo.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getLocalDriver = (carrierId: number): DeliveryDriver | undefined =>
    localDrivers.find(d => d.shipday_carrier_id === carrierId);

  const orphanCarriers = carriers.filter(c => !getLocalDriver(c.id));

  const filteredCarriers = searchTerm.trim()
    ? carriers.filter(c => {
        const q = searchTerm.toLowerCase();
        return (
          c.name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.phoneNumber?.toLowerCase().includes(q) ||
          String(c.id).includes(q)
        );
      })
    : carriers;

  const handleAddCarrier = () => {
    setEditingDriver(null);
    setIsFormOpen(true);
  };

  const handleEditCarrier = (driver: DeliveryDriver) => {
    setEditingDriver(driver);
    setIsFormOpen(true);
  };

  const handleDeleteCarrier = (driver: DeliveryDriver) => {
    setDriverToDelete(driver);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: CreateDeliveryDriverData) => {
    setOperationLoading(true);
    setError(null);
    try {
      if (editingDriver) {
        await deliveryDriverService.editCarrierAndDriver(editingDriver.id, {
          driver_name: formData.driver_name,
          driver_phone: formData.driver_phone,
          driver_email: formData.driver_email,
          is_active: formData.is_active
        });
        showSuccess('Carrier actualizado correctamente en Shipday');
      } else {
        await deliveryDriverService.createCarrierAndDriver(formData);
        showSuccess('Carrier creado correctamente en Shipday');
      }
      setIsFormOpen(false);
      setEditingDriver(null);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al guardar el carrier';
      setError(message);
    } finally {
      setOperationLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!driverToDelete) return;
    setOperationLoading(true);
    setError(null);
    try {
      await deliveryDriverService.deleteCarrierAndDriver(driverToDelete.id);
      setIsDeleteDialogOpen(false);
      setDriverToDelete(null);
      showSuccess('Carrier eliminado correctamente de Shipday');
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al eliminar el carrier';
      setError(message);
    } finally {
      setOperationLoading(false);
    }
  };

  const handleOpenCarrierNumberModal = (driver: DeliveryDriver) => {
    setCarrierNumberModal({ driver });
    setCarrierNumberInput(driver.carrier_number != null ? String(driver.carrier_number) : '');
    setTimeout(() => carrierNumberInputRef.current?.focus(), 50);
  };

  const handleSaveCarrierNumber = async () => {
    if (!carrierNumberModal) return;
    const trimmed = carrierNumberInput.trim();
    const value = trimmed === '' ? null : parseInt(trimmed, 10);
    if (trimmed !== '' && (isNaN(value!) || value! < 1)) return;
    setCarrierNumberLoading(true);
    try {
      await deliveryDriverService.updateCarrierNumber(carrierNumberModal.driver.id, value);
      showSuccess('Número de repartidor actualizado');
      setCarrierNumberModal(null);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al actualizar el número';
      setError(message);
    } finally {
      setCarrierNumberLoading(false);
    }
  };

  const handleImportCarrier = async (carrier: ShipdayCarrier) => {
    setImportingCarrierId(carrier.id);
    setError(null);
    try {
      await deliveryDriverService.importCarrierFromShipday(carrier);
      showSuccess(`${carrier.name} importado al sistema`);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al importar el carrier';
      setError(message);
    } finally {
      setImportingCarrierId(null);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6" style={{ margin: '0 2vw' }}>
        <div className="px-2 py-4 sm:px-4 sm:py-6">
          <div className="flex items-center gap-4 mb-2">
            <button
              onClick={() => navigate('/envios')}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Control de Envíos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">Repartidores</h1>
              <p className="text-gray-500 text-sm mt-0.5">Carriers de Shipday</p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ margin: '0 2vw' }} className="pb-10">
        {successMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)}>
              <XCircle className="w-4 h-4 text-red-500 hover:text-red-700" />
            </button>
          </div>
        )}

        {shipdayConfigured === false && !loading && (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Shipday no configurado</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Para gestionar los repartidores, primero configura la API de Shipday en
              Administración &rarr; Configuración de Shipday.
            </p>
          </div>
        )}

        {shipdayConfigured && (
          <>
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleAddCarrier}
                  disabled={loading || operationLoading}
                  className="bg-primary-500 hover:bg-primary-600 text-white px-5 py-2.5 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  <Plus className="w-5 h-5" />
                  Nuevo Carrier
                </button>
                <button
                  onClick={loadData}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Actualizar
                </button>
              </div>

              <div className="w-full sm:w-72">
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nombre, email o teléfono..."
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                <span className="ml-2 text-gray-600">Cargando carriers de Shipday...</span>
              </div>
            ) : carriers.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-14 text-center">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Truck className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Sin carriers en Shipday</h3>
                <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                  No hay repartidores registrados aún. Crea el primero para que puedan recibir pedidos en la app.
                </p>
                <button
                  onClick={handleAddCarrier}
                  className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2 mx-auto shadow-md"
                >
                  <Plus className="w-5 h-5" />
                  Crear Primer Carrier
                </button>
              </div>
            ) : (
              <>
                <div className="text-sm text-gray-500 mb-3">
                  {filteredCarriers.length !== carriers.length
                    ? `${filteredCarriers.length} de ${carriers.length} carriers`
                    : `${carriers.length} carrier${carriers.length !== 1 ? 's' : ''} en Shipday`}
                </div>

                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  {/* Table header — desktop */}
                  <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-4 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    <div className="col-span-1">ID</div>
                    <div className="col-span-3">Nombre</div>
                    <div className="col-span-2">Teléfono</div>
                    <div className="col-span-3">Email</div>
                    <div className="col-span-1">Estado</div>
                    <div className="col-span-2 text-right">Acciones</div>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {filteredCarriers.map(carrier => {
                      const localDriver = getLocalDriver(carrier.id);
                      const isImporting = importingCarrierId === carrier.id;
                      const isOrphan = !localDriver;

                      return (
                        <div
                          key={carrier.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          {/* Mobile */}
                          <div className="lg:hidden p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-mono font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                  #{carrier.id}
                                </span>
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${carrier.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                                  {carrier.isActive ? 'Activo' : 'Inactivo'}
                                </span>
                                {carrier.isOnShift && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    En turno
                                  </span>
                                )}
                              </div>
                              {localDriver ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenCarrierNumberModal(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                                    title={localDriver.carrier_number != null ? `No. ${localDriver.carrier_number}` : 'Asignar número'}
                                  >
                                    <Hash className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleEditCarrier(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Editar carrier"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCarrier(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Eliminar carrier"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleImportCarrier(carrier)}
                                  disabled={isImporting || operationLoading}
                                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-primary-50 hover:text-primary-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50"
                                >
                                  {isImporting ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Download className="w-3 h-3" />
                                  )}
                                  Importar
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              {carrier.carrierPhoto ? (
                                <img src={carrier.carrierPhoto} alt={carrier.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                                  <Users className="w-4 h-4 text-primary-600" />
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-semibold text-gray-900 text-sm">{carrier.name}</p>
                                  {localDriver?.carrier_number != null && (
                                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-white bg-gray-700 px-1.5 py-0.5 rounded">
                                      <Hash className="w-2.5 h-2.5" />{localDriver.carrier_number}
                                    </span>
                                  )}
                                </div>
                                {carrier.phoneNumber && (
                                  <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                                    <Phone className="w-3 h-3" />
                                    <span>{carrier.phoneNumber}</span>
                                  </div>
                                )}
                                {carrier.email && (
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Mail className="w-3 h-3" />
                                    <span>{carrier.email}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            {isOrphan && (
                              <div className="mt-2 flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-lg w-fit">
                                <AlertCircle className="w-3 h-3" />
                                Solo en Shipday — importar para gestionar
                              </div>
                            )}
                          </div>

                          {/* Desktop */}
                          <div className="hidden lg:grid grid-cols-12 gap-4 items-center px-6 py-4">
                            <div className="col-span-1">
                              <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                #{carrier.id}
                              </span>
                            </div>
                            <div className="col-span-3">
                              <div className="flex items-center gap-3">
                                {carrier.carrierPhoto ? (
                                  <img src={carrier.carrierPhoto} alt={carrier.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                                    <Users className="w-4 h-4 text-primary-600" />
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-gray-900 text-sm">{carrier.name}</p>
                                    {localDriver?.carrier_number != null && (
                                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-white bg-gray-700 px-1.5 py-0.5 rounded">
                                        <Hash className="w-2.5 h-2.5" />{localDriver.carrier_number}
                                      </span>
                                    )}
                                  </div>
                                  {carrier.isOnShift && (
                                    <span className="text-xs text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-medium">
                                      En turno
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="col-span-2 text-sm text-gray-600">
                              {carrier.phoneNumber ? (
                                <div className="flex items-center gap-1">
                                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                                  <span>{carrier.phoneNumber}</span>
                                </div>
                              ) : <span className="text-gray-300">—</span>}
                            </div>
                            <div className="col-span-3 text-sm text-gray-600 truncate">
                              {carrier.email ? (
                                <div className="flex items-center gap-1">
                                  <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                  <span className="truncate">{carrier.email}</span>
                                </div>
                              ) : <span className="text-gray-300">—</span>}
                            </div>
                            <div className="col-span-1">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${carrier.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                                {carrier.isActive ? 'Activo' : 'Inactivo'}
                              </span>
                            </div>
                            <div className="col-span-2 flex items-center justify-end gap-1">
                              {localDriver ? (
                                <>
                                  <button
                                    onClick={() => handleOpenCarrierNumberModal(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                                    title={localDriver.carrier_number != null ? `No. ${localDriver.carrier_number} — cambiar` : 'Asignar número'}
                                  >
                                    <Hash className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleEditCarrier(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                                    title="Editar carrier"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCarrier(localDriver)}
                                    disabled={operationLoading}
                                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                    title="Eliminar carrier"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => handleImportCarrier(carrier)}
                                  disabled={isImporting || operationLoading}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 hover:bg-primary-50 hover:text-primary-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50 font-medium"
                                  title="Importar al sistema local"
                                >
                                  {isImporting ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Download className="w-3.5 h-3.5" />
                                  )}
                                  Importar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {orphanCarriers.length > 0 && !searchTerm && (
                  <div className="mt-4 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{orphanCarriers.length} carrier{orphanCarriers.length !== 1 ? 's' : ''}</strong> existen en Shipday pero no en el sistema local. Usa "Importar" para gestionar sus pedidos desde aquí.
                    </span>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {carrierNumberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setCarrierNumberModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="bg-gray-100 p-2 rounded-xl">
                  <Hash className="w-5 h-5 text-gray-700" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Número de repartidor</h2>
                  <p className="text-sm text-gray-500">{carrierNumberModal.driver.driver_name}</p>
                </div>
              </div>
              <button
                onClick={() => setCarrierNumberModal(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Número
              </label>
              <input
                ref={carrierNumberInputRef}
                type="number"
                min="1"
                value={carrierNumberInput}
                onChange={e => setCarrierNumberInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveCarrierNumber(); if (e.key === 'Escape') setCarrierNumberModal(null); }}
                placeholder="Ej. 1, 2, 3..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
              <p className="mt-1.5 text-xs text-gray-400">Deja vacío para quitar el número asignado</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setCarrierNumberModal(null)}
                disabled={carrierNumberLoading}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveCarrierNumber}
                disabled={carrierNumberLoading}
                className="flex-1 px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {carrierNumberLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      <DriverForm
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingDriver(null); }}
        onSubmit={handleFormSubmit}
        editingDriver={editingDriver}
        loading={operationLoading}
      />

      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => { setIsDeleteDialogOpen(false); setDriverToDelete(null); }}
        onConfirm={handleConfirmDelete}
        driver={driverToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Repartidores;
