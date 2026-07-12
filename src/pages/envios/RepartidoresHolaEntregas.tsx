import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader as Loader2, CircleAlert as AlertCircle, RefreshCw, CircleCheck as CheckCircle, Circle as XCircle, Phone, Mail, Users, Download, Link2, Unlink, Navigation, Hash } from 'lucide-react';
import { DeliveryDriver } from '../../types/deliveryDriver';
import {
  deliveryTrackingDriverService,
  TrackingAppDriver
} from '../../services/deliveryTrackingDriverService';
import { deliveryDriverService } from '../../services/deliveryDriverService';

const RepartidoresHolaEntregas: React.FC = () => {
  const navigate = useNavigate();

  const [trackingDrivers, setTrackingDrivers] = useState<TrackingAppDriver[]>([]);
  const [localDrivers, setLocalDrivers] = useState<DeliveryDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);

  const [importingDriverId, setImportingDriverId] = useState<string | null>(null);
  const [linkingDriverId, setLinkingDriverId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [linkModal, setLinkModal] = useState<{ trackingDriver: TrackingAppDriver } | null>(null);
  const [selectedLocalDriverId, setSelectedLocalDriverId] = useState<string>('');

  const [carrierNumberModal, setCarrierNumberModal] = useState<{ driver: DeliveryDriver } | null>(null);
  const [carrierNumberInput, setCarrierNumberInput] = useState('');
  const [carrierNumberLoading, setCarrierNumberLoading] = useState(false);
  const carrierNumberInputRef = useRef<HTMLInputElement>(null);

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const configured = await deliveryTrackingDriverService.isConfigured();
      setIsConfigured(configured);

      if (!configured) {
        setLoading(false);
        return;
      }

      const [drivers, local] = await Promise.all([
        deliveryTrackingDriverService.getDriversFromTrackingApp(),
        deliveryTrackingDriverService.getLocalDrivers()
      ]);

      setTrackingDrivers(drivers);
      setLocalDrivers(local);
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

  const getLinkedLocalDriver = (trackingDriverId: string): DeliveryDriver | undefined =>
    localDrivers.find(d => d.tracking_driver_id === trackingDriverId);

  const unlinkedLocalDrivers = localDrivers.filter(
    d => !d.tracking_driver_id && d.is_active
  );

  const filteredDrivers = searchTerm.trim()
    ? trackingDrivers.filter(d => {
        const q = searchTerm.toLowerCase();
        return (
          d.name?.toLowerCase().includes(q) ||
          d.email?.toLowerCase().includes(q) ||
          d.phone?.toLowerCase().includes(q)
        );
      })
    : trackingDrivers;

  const handleImportDriver = async (driver: TrackingAppDriver) => {
    setImportingDriverId(driver.id);
    setError(null);
    try {
      await deliveryTrackingDriverService.importDriverFromTrackingApp(driver);
      showSuccess(`${driver.name} importado al sistema`);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al importar el repartidor';
      setError(message);
    } finally {
      setImportingDriverId(null);
    }
  };

  const handleOpenLinkModal = (trackingDriver: TrackingAppDriver) => {
    setLinkModal({ trackingDriver });
    setSelectedLocalDriverId('');
  };

  const handleLinkDriver = async () => {
    if (!linkModal || !selectedLocalDriverId) return;
    setLinkingDriverId(linkModal.trackingDriver.id);
    setError(null);
    try {
      await deliveryTrackingDriverService.linkLocalDriverToTrackingApp(
        selectedLocalDriverId,
        linkModal.trackingDriver.id
      );
      showSuccess(`${linkModal.trackingDriver.name} vinculado correctamente`);
      setLinkModal(null);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al vincular el repartidor';
      setError(message);
    } finally {
      setLinkingDriverId(null);
    }
  };

  const handleUnlinkDriver = async (localDriver: DeliveryDriver) => {
    setLinkingDriverId(localDriver.tracking_driver_id || '');
    setError(null);
    try {
      await deliveryTrackingDriverService.unlinkLocalDriverFromTrackingApp(localDriver.id);
      showSuccess(`${localDriver.driver_name} desvinculado`);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al desvincular';
      setError(message);
    } finally {
      setLinkingDriverId(null);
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
      showSuccess('Numero de repartidor actualizado');
      setCarrierNumberModal(null);
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al actualizar el numero';
      setError(message);
    } finally {
      setCarrierNumberLoading(false);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6" style={{ margin: '0 2vw' }}>
        <div className="px-2 py-4 sm:px-4 sm:py-6">
          <div className="flex items-center gap-4 mb-2">
            <button
              onClick={() => navigate('/envios')}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
              aria-label="Volver a Control de Envios"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">Repartidores Hola Entregas</h1>
              <p className="text-gray-500 text-sm mt-0.5">Repartidores de la app Delivery Tracking</p>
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

        {isConfigured === false && !loading && (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="bg-amber-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Navigation className="w-8 h-8 text-amber-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Delivery Tracking no configurado</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Para gestionar los repartidores de Hola Entregas, primero configura la conexion en
              Administracion &rarr; Delivery Tracking.
            </p>
          </div>
        )}

        {isConfigured && (
          <>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div className="flex items-center gap-3">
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
                    placeholder="Buscar por nombre, email o telefono..."
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                <span className="ml-2 text-gray-600">Cargando repartidores de Hola Entregas...</span>
              </div>
            ) : trackingDrivers.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-14 text-center">
                <div className="bg-amber-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Navigation className="w-8 h-8 text-amber-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Sin repartidores en Hola Entregas</h3>
                <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                  No hay repartidores activos en la app de Delivery Tracking. Crea repartidores desde la app primero.
                </p>
              </div>
            ) : (
              <>
                <div className="text-sm text-gray-500 mb-3">
                  {filteredDrivers.length !== trackingDrivers.length
                    ? `${filteredDrivers.length} de ${trackingDrivers.length} repartidores`
                    : `${trackingDrivers.length} repartidor${trackingDrivers.length !== 1 ? 'es' : ''} en Hola Entregas`}
                </div>

                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-4 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    <div className="col-span-3">Nombre</div>
                    <div className="col-span-2">Telefono</div>
                    <div className="col-span-3">Email</div>
                    <div className="col-span-1">Estado</div>
                    <div className="col-span-1">Vinculado</div>
                    <div className="col-span-2 text-right">Acciones</div>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {filteredDrivers.map(driver => {
                      const linkedLocal = getLinkedLocalDriver(driver.id);
                      const isImporting = importingDriverId === driver.id;
                      const isLinking = linkingDriverId === driver.id;

                      return (
                        <div key={driver.id} className="hover:bg-gray-50 transition-colors">
                          {/* Mobile */}
                          <div className="lg:hidden p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${driver.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                                  {driver.status === 'active' ? 'Activo' : 'Inactivo'}
                                </span>
                                {linkedLocal && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                    <CheckCircle className="w-3 h-3" />
                                    Vinculado
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {linkedLocal ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleOpenCarrierNumberModal(linkedLocal)}
                                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-amber-50 hover:text-amber-700 text-gray-600 rounded-lg transition-colors"
                                      title="Asignar numero"
                                    >
                                      <Hash className="w-3 h-3" />
                                      {linkedLocal.carrier_number != null ? linkedLocal.carrier_number : ''}
                                    </button>
                                    <button
                                      onClick={() => handleUnlinkDriver(linkedLocal)}
                                      disabled={isLinking}
                                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50"
                                      title="Desvincular"
                                    >
                                      {isLinking ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Unlink className="w-3 h-3" />
                                      )}
                                      Desvincular
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleImportDriver(driver)}
                                      disabled={isImporting || isLinking}
                                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-amber-50 hover:text-amber-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50"
                                      title="Importar como nuevo"
                                    >
                                      {isImporting ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Download className="w-3 h-3" />
                                      )}
                                      Importar
                                    </button>
                                    {unlinkedLocalDrivers.length > 0 && (
                                      <button
                                        onClick={() => handleOpenLinkModal(driver)}
                                        disabled={isImporting || isLinking}
                                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50"
                                        title="Vincular a existente"
                                      >
                                        <Link2 className="w-3 h-3" />
                                        Vincular
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                                <Users className="w-4 h-4 text-amber-600" />
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 text-sm">{driver.name}</p>
                                {driver.phone && (
                                  <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                                    <Phone className="w-3 h-3" />
                                    <span>{driver.phone}</span>
                                  </div>
                                )}
                                {driver.email && (
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Mail className="w-3 h-3" />
                                    <span>{driver.email}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Desktop */}
                          <div className="hidden lg:grid grid-cols-12 gap-4 items-center px-6 py-4">
                            <div className="col-span-3">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                                  <Users className="w-4 h-4 text-amber-600" />
                                </div>
                                <p className="font-semibold text-gray-900 text-sm">{driver.name}</p>
                              </div>
                            </div>
                            <div className="col-span-2 text-sm text-gray-600">
                              {driver.phone ? (
                                <div className="flex items-center gap-1">
                                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                                  <span>{driver.phone}</span>
                                </div>
                              ) : <span className="text-gray-300">&mdash;</span>}
                            </div>
                            <div className="col-span-3 text-sm text-gray-600 truncate">
                              {driver.email ? (
                                <div className="flex items-center gap-1">
                                  <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                  <span className="truncate">{driver.email}</span>
                                </div>
                              ) : <span className="text-gray-300">&mdash;</span>}
                            </div>
                            <div className="col-span-1">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${driver.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                                {driver.status === 'active' ? 'Activo' : 'Inactivo'}
                              </span>
                            </div>
                            <div className="col-span-1">
                              {linkedLocal ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                  <CheckCircle className="w-3 h-3" />
                                  Si
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                                  No
                                </span>
                              )}
                            </div>
                            <div className="col-span-2 flex items-center justify-end gap-1.5">
                              {linkedLocal ? (
                                <>
                                  <button
                                    onClick={() => handleOpenCarrierNumberModal(linkedLocal)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 hover:bg-amber-50 hover:text-amber-700 text-gray-600 rounded-lg transition-colors font-medium"
                                    title="Asignar numero de repartidor"
                                  >
                                    <Hash className="w-3.5 h-3.5" />
                                    {linkedLocal.carrier_number != null ? linkedLocal.carrier_number : ''}
                                  </button>
                                  <button
                                    onClick={() => handleUnlinkDriver(linkedLocal)}
                                    disabled={isLinking}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50 font-medium"
                                    title="Desvincular repartidor local"
                                  >
                                    {isLinking ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Unlink className="w-3.5 h-3.5" />
                                    )}
                                    Desvincular
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => handleImportDriver(driver)}
                                    disabled={isImporting || isLinking}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 hover:bg-amber-50 hover:text-amber-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50 font-medium"
                                    title="Importar como nuevo repartidor local"
                                  >
                                    {isImporting ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                    Importar
                                  </button>
                                  {unlinkedLocalDrivers.length > 0 && (
                                    <button
                                      onClick={() => handleOpenLinkModal(driver)}
                                      disabled={isImporting || isLinking}
                                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-600 rounded-lg transition-colors disabled:opacity-50 font-medium"
                                      title="Vincular a repartidor local existente"
                                    >
                                      <Link2 className="w-3.5 h-3.5" />
                                      Vincular
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Info about unlinked drivers */}
                {trackingDrivers.filter(d => !getLinkedLocalDriver(d.id)).length > 0 && !searchTerm && (
                  <div className="mt-4 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{trackingDrivers.filter(d => !getLinkedLocalDriver(d.id)).length} repartidor{trackingDrivers.filter(d => !getLinkedLocalDriver(d.id)).length !== 1 ? 'es' : ''}</strong> en Hola Entregas no estan vinculados al sistema local. Usa "Importar" para crear un nuevo registro o "Vincular" para conectar con un repartidor existente.
                    </span>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Link Modal */}
      {linkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setLinkModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="bg-amber-100 p-2 rounded-xl">
                  <Link2 className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Vincular Repartidor</h2>
                  <p className="text-sm text-gray-500">{linkModal.trackingDriver.name}</p>
                </div>
              </div>
              <button
                onClick={() => setLinkModal(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              Selecciona un repartidor local existente para vincular con <strong>{linkModal.trackingDriver.name}</strong> de Hola Entregas.
            </p>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Repartidor local
              </label>
              <select
                value={selectedLocalDriverId}
                onChange={e => setSelectedLocalDriverId(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
              >
                <option value="">Selecciona un repartidor...</option>
                {unlinkedLocalDrivers.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.driver_name} ({d.driver_id})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setLinkModal(null)}
                disabled={!!linkingDriverId}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleLinkDriver}
                disabled={!selectedLocalDriverId || !!linkingDriverId}
                className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {linkingDriverId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Link2 className="w-4 h-4" />
                )}
                Vincular
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Carrier Number Modal */}
      {carrierNumberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setCarrierNumberModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="bg-amber-100 p-2 rounded-xl">
                  <Hash className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Numero de repartidor</h2>
                  <p className="text-sm text-gray-500">{carrierNumberModal.driver.driver_name}</p>
                </div>
              </div>
              <button
                onClick={() => setCarrierNumberModal(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Numero
              </label>
              <input
                ref={carrierNumberInputRef}
                type="number"
                min="1"
                value={carrierNumberInput}
                onChange={e => setCarrierNumberInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveCarrierNumber(); if (e.key === 'Escape') setCarrierNumberModal(null); }}
                placeholder="Ej. 1, 2, 3..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
              />
              <p className="mt-1.5 text-xs text-gray-400">Deja vacio para quitar el numero asignado</p>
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
                className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {carrierNumberLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RepartidoresHolaEntregas;
