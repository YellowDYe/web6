import React from 'react';
import {
  Edit, Trash2, User, Calendar,
  ChevronUp, ChevronDown, ChevronsUpDown,
  Phone, Mail, ToggleLeft, ToggleRight,
  CheckCircle, RefreshCw, Loader2, Hash
} from 'lucide-react';
import { DeliveryDriver } from '../../types/deliveryDriver';

type SortField = 'driver_id' | 'driver_name' | 'driver_phone' | 'driver_email' | 'is_active' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

interface DriverListProps {
  drivers: DeliveryDriver[];
  onEdit: (driver: DeliveryDriver) => void;
  onDelete: (driver: DeliveryDriver) => void;
  onToggleStatus: (driver: DeliveryDriver) => void;
  onSyncShipday?: (driverId: string) => Promise<void>;
  loading?: boolean;
  syncingDriverId?: string | null;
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
    >
      <span>{label}</span>
      {getSortIcon()}
    </button>
  );
};

const ShipdayBadge: React.FC<{ driver: DeliveryDriver; onSync?: (id: string) => Promise<void>; isSyncing: boolean }> = ({
  driver,
  onSync,
  isSyncing
}) => {
  if (driver.shipday_carrier_id) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <CheckCircle className="w-3 h-3" />
        Shipday
      </span>
    );
  }

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onSync && onSync(driver.id);
      }}
      disabled={isSyncing}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 hover:bg-amber-100 hover:text-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      title="Sincronizar con Shipday"
    >
      {isSyncing ? (
        <Loader2 className="w-3 h-3 animate-spin" />
      ) : (
        <RefreshCw className="w-3 h-3" />
      )}
      {isSyncing ? 'Sincronizando...' : 'Sin sincronizar'}
    </button>
  );
};

const DriverList: React.FC<DriverListProps> = ({
  drivers,
  onEdit,
  onDelete,
  onToggleStatus,
  onSyncShipday,
  loading = false,
  syncingDriverId = null,
  onSort,
  sortField,
  sortDirection
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (drivers.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron repartidores
        </h3>
        <p className="text-gray-600">
          No hay repartidores que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Desktop Header */}
      <div className="hidden xl:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader field="driver_id" label="ID" currentSortField={sortField} currentSortDirection={sortDirection} onSort={handleSort} />
              ) : 'ID'}
            </div>
            <div className="col-span-1">No.</div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader field="driver_name" label="Nombre" currentSortField={sortField} currentSortDirection={sortDirection} onSort={handleSort} />
              ) : 'Nombre'}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader field="driver_phone" label="Teléfono" currentSortField={sortField} currentSortDirection={sortDirection} onSort={handleSort} />
              ) : 'Teléfono'}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader field="driver_email" label="Email" currentSortField={sortField} currentSortDirection={sortDirection} onSort={handleSort} />
              ) : 'Email'}
            </div>
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader field="is_active" label="Estado" currentSortField={sortField} currentSortDirection={sortDirection} onSort={handleSort} />
              ) : 'Estado'}
            </div>
            <div className="col-span-1">Shipday</div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Driver List */}
      <div className="divide-y divide-gray-100">
        {drivers.map((driver) => {
          const isDriverSyncing = syncingDriverId === driver.id;

          return (
            <div
              key={driver.id}
              className="p-6 hover:bg-gray-50 transition-colors duration-200"
            >
              {/* Mobile Layout */}
              <div className="md:hidden">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded-full">
                      {driver.driver_id}
                    </span>
                    {driver.carrier_number != null && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-gray-700 px-1.5 py-0.5 rounded">
                        <Hash className="w-3 h-3" />{driver.carrier_number}
                      </span>
                    )}
                    <ShipdayBadge driver={driver} onSync={onSyncShipday} isSyncing={isDriverSyncing} />
                  </div>
                  <div className="flex space-x-1 flex-shrink-0">
                    <button
                      onClick={() => onToggleStatus(driver)}
                      className={`p-1.5 rounded-md transition-colors ${driver.is_active ? 'text-success-600 hover:bg-success-50' : 'text-gray-400 hover:bg-gray-100'}`}
                      title={driver.is_active ? 'Desactivar repartidor' : 'Activar repartidor'}
                    >
                      {driver.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => onEdit(driver)}
                      className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
                      title="Editar repartidor"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(driver)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      title="Eliminar repartidor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mb-2">
                  <h3 className="text-base font-semibold text-gray-900 mb-1">{driver.driver_name}</h3>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="w-3 h-3 mr-1" />
                      <span>{driver.driver_phone}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="w-3 h-3 mr-1" />
                      <span className="truncate">{driver.driver_email}</span>
                    </div>
                  </div>
                  <div className="mt-2">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${driver.is_active ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'}`}>
                      {driver.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center text-xs text-gray-500">
                  <Calendar className="w-3 h-3 mr-1" />
                  <span>Creado: {formatDate(driver.created_at)}</span>
                </div>
              </div>

              {/* Tablet Layout */}
              <div className="hidden md:block xl:hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <User className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <div className="flex items-center flex-wrap gap-1.5 mb-1">
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded-full">
                          {driver.driver_id}
                        </span>
                        {driver.carrier_number != null && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-gray-700 px-1.5 py-0.5 rounded">
                            <Hash className="w-3 h-3" />{driver.carrier_number}
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${driver.is_active ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'}`}>
                          {driver.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                        <ShipdayBadge driver={driver} onSync={onSyncShipday} isSyncing={isDriverSyncing} />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900">{driver.driver_name}</h3>
                      <div className="space-y-1 mt-1">
                        <div className="flex items-center text-sm text-gray-600">
                          <Phone className="w-3 h-3 mr-1" />
                          <span>{driver.driver_phone}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Mail className="w-3 h-3 mr-1" />
                          <span className="truncate">{driver.driver_email}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-1.5">
                    <button
                      onClick={() => onToggleStatus(driver)}
                      className={`p-2 rounded-lg transition-colors ${driver.is_active ? 'text-success-600 hover:bg-success-50' : 'text-gray-400 hover:bg-gray-100'}`}
                      title={driver.is_active ? 'Desactivar repartidor' : 'Activar repartidor'}
                    >
                      {driver.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => onEdit(driver)}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar repartidor"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(driver)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar repartidor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desktop Layout */}
              <div className="hidden xl:block">
                <div className="grid grid-cols-12 gap-4 items-center">
                  {/* ID */}
                  <div className="col-span-1">
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {driver.driver_id}
                    </span>
                  </div>

                  {/* Carrier Number */}
                  <div className="col-span-1">
                    {driver.carrier_number != null ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-gray-700 px-2 py-1 rounded-lg">
                        <Hash className="w-3 h-3" />{driver.carrier_number}
                      </span>
                    ) : (
                      <span className="text-gray-300 text-sm">—</span>
                    )}
                  </div>

                  {/* Name */}
                  <div className="col-span-2">
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                        <User className="w-4 h-4 text-primary-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900">{driver.driver_name}</h3>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="col-span-2">
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="w-3 h-3 mr-1" />
                      <span>{driver.driver_phone}</span>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="col-span-2">
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="w-3 h-3 mr-1" />
                      <span className="truncate">{driver.driver_email}</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="col-span-1">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${driver.is_active ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'}`}>
                      {driver.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  {/* Shipday */}
                  <div className="col-span-1">
                    <ShipdayBadge driver={driver} onSync={onSyncShipday} isSyncing={isDriverSyncing} />
                  </div>

                  {/* Actions */}
                  <div className="col-span-2">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => onToggleStatus(driver)}
                        className={`p-2 rounded-lg transition-colors ${driver.is_active ? 'text-success-600 hover:bg-success-50' : 'text-gray-400 hover:bg-gray-100'}`}
                        title={driver.is_active ? 'Desactivar repartidor' : 'Activar repartidor'}
                      >
                        {driver.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => onEdit(driver)}
                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Editar repartidor"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(driver)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar repartidor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DriverList;
