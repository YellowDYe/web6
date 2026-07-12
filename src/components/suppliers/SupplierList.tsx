import React from 'react';
import { Edit, Trash2, Truck, Calendar, ChevronUp, ChevronDown, ChevronsUpDown, User, Mail, Phone, MapPin, ToggleLeft, ToggleRight, Building } from 'lucide-react';
import { Supplier, SupplierCategory } from '../../types/supplier';

type SortField = 'supplier_id' | 'supplier_name' | 'supplier_category' | 'contact_person' | 'email' | 'created_at' | 'is_active';
type SortDirection = 'asc' | 'desc' | null;

interface SupplierListProps {
  suppliers: Supplier[];
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onToggleStatus: (supplier: Supplier) => void;
  loading?: boolean;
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
      aria-label={`Sort by ${label} ${isActive ? (currentSortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
    >
      <span>{label}</span>
      {getSortIcon()}
    </button>
  );
};

const SupplierList: React.FC<SupplierListProps> = ({
  suppliers,
  onEdit,
  onDelete,
  onToggleStatus,
  loading = false,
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
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (suppliers.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Truck className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron proveedores
        </h3>
        <p className="text-gray-600">
          No hay proveedores que coincidan con los criterios de búsqueda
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
              {showSortableHeaders ? (
                <SortableHeader
                  field="supplier_id"
                  label="ID"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'ID'
              )}
            </div>
            <div className="col-span-3">
              {showSortableHeaders ? (
                <SortableHeader
                  field="supplier_name"
                  label="Proveedor"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Proveedor'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="supplier_category"
                  label="Categoría"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Categoría'
              )}
            </div>
            <div className="col-span-4">
              {showSortableHeaders ? (
                <SortableHeader
                  field="contact_person"
                  label="Contacto"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Contacto'
              )}
            </div>
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader
                  field="is_active"
                  label="Estado"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Estado'
              )}
            </div>
            <div className="col-span-1 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Supplier List */}
      <div className="divide-y divide-gray-100 p-2 sm:p-4 md:p-6 lg:p-8">
        {suppliers.map((supplier) => (
          <div
            key={supplier.id}
            className="p-4 sm:p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="md:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                    <Truck className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {supplier.supplier_id}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onToggleStatus(supplier)}
                    className={`p-2 rounded-lg transition-colors ${
                      supplier.is_active 
                        ? 'text-success-600 hover:bg-success-50' 
                        : 'text-gray-400 hover:bg-gray-100'
                    }`}
                    title={supplier.is_active ? 'Desactivar proveedor' : 'Activar proveedor'}
                    aria-label={`${supplier.is_active ? 'Desactivar' : 'Activar'} proveedor ${supplier.supplier_name}`}
                  >
                    {supplier.is_active ? (
                      <ToggleRight className="w-4 h-4" />
                    ) : (
                      <ToggleLeft className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => onEdit(supplier)}
                    className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Editar proveedor"
                    aria-label={`Editar proveedor ${supplier.supplier_name}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(supplier)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Eliminar proveedor"
                    aria-label={`Eliminar proveedor ${supplier.supplier_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-3 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                  {supplier.supplier_name}
                </h3>

                {/* Contact Info */}
                <div className="space-y-1 mb-3">
                  {supplier.contact_person && (
                    <div className="flex items-center text-sm text-gray-600 min-w-0">
                      <User className="w-3 h-3 mr-2" />
                      <span className="truncate">{supplier.contact_person}</span>
                    </div>
                  )}
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Building className="w-3 h-3 mr-2" />
                    <span className="truncate">{supplier.supplier_category}</span>
                  </div>
                  {supplier.email && (
                    <div className="flex items-center text-sm text-gray-600 min-w-0">
                      <Mail className="w-3 h-3 mr-2" />
                      <span className="truncate">{supplier.email}</span>
                    </div>
                  )}
                  {supplier.phone && (
                    <div className="flex items-center text-sm text-gray-600 min-w-0">
                      <Phone className="w-3 h-3 mr-2" />
                      <span className="truncate">{supplier.phone}</span>
                    </div>
                  )}
                  {supplier.address && (
                    <div className="flex items-start text-sm text-gray-600 min-w-0">
                      <MapPin className="w-3 h-3 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="truncate">{supplier.address}</span>
                    </div>
                  )}
                </div>

                {/* Status and Description */}
                <div className="mb-3">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      supplier.is_active 
                        ? 'bg-success-100 text-success-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {supplier.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                    {supplier.rfc && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 font-mono">
                        RFC: {supplier.rfc}
                      </span>
                    )}
                  </div>
                  {supplier.description && (
                    <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                      {supplier.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center text-xs text-gray-500">
                <Calendar className="w-3 h-3 mr-1" />
                <span>Registrado: {formatDate(supplier.created_at)}</span>
              </div>
            </div>

            {/* Tablet Layout */}
            <div className="hidden md:block lg:hidden">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <Truck className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                          {supplier.supplier_id}
                        </span>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          supplier.is_active 
                            ? 'bg-success-100 text-success-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {supplier.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {supplier.supplier_name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {supplier.supplier_category}
                      </p>
                      <p className="text-sm text-gray-600">
                        {supplier.contact_person || 'Sin contacto'} • {supplier.email || 'Sin email'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onToggleStatus(supplier)}
                      className={`p-2 rounded-lg transition-colors ${
                        supplier.is_active 
                          ? 'text-success-600 hover:bg-success-50' 
                          : 'text-gray-400 hover:bg-gray-100'
                      }`}
                      title={supplier.is_active ? 'Desactivar proveedor' : 'Activar proveedor'}
                      aria-label={`${supplier.is_active ? 'Desactivar' : 'Activar'} proveedor ${supplier.supplier_name}`}
                    >
                      {supplier.is_active ? (
                        <ToggleRight className="w-4 h-4" />
                      ) : (
                        <ToggleLeft className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => onEdit(supplier)}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar proveedor"
                      aria-label={`Editar proveedor ${supplier.supplier_name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(supplier)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar proveedor"
                      aria-label={`Eliminar proveedor ${supplier.supplier_name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-2 xl:gap-4 items-center min-w-0">
                {/* ID Column */}
                <div className="col-span-1 min-w-0">
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    {supplier.supplier_id}
                  </span>
                </div>

                {/* Supplier Name Column */}
                <div className="col-span-3 min-w-0">
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <Truck className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {supplier.supplier_name}
                      </h3>
                      {supplier.description && (
                        <p className="text-sm text-gray-600 truncate">
                          {supplier.description}
                        </p>
                      )}
                      {/* Fiscal Info */}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {supplier.rfc && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 font-mono">
                            RFC: {supplier.rfc}
                          </span>
                        )}
                        {supplier.neighborhood && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            {supplier.neighborhood}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Category Column */}
                <div className="col-span-2 min-w-0">
                  <div className="flex items-center space-x-2">
                    <Building className="w-3 h-3 text-gray-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700 truncate">
                      {supplier.supplier_category}
                    </span>
                  </div>
                </div>

                {/* Contact Info Column */}
                <div className="col-span-4 min-w-0">
                  <div className="space-y-1">
                    {supplier.contact_person && (
                      <div className="flex items-center text-sm text-gray-600 min-w-0">
                        <User className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{supplier.contact_person}</span>
                      </div>
                    )}
                    {supplier.email && (
                      <div className="flex items-center text-sm text-gray-600 min-w-0">
                        <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{supplier.email}</span>
                      </div>
                    )}
                    {supplier.phone && (
                      <div className="flex items-center text-sm text-gray-600 min-w-0">
                        <Phone className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{supplier.phone}</span>
                      </div>
                    )}
                    {supplier.address && (
                      <div className="flex items-start text-sm text-gray-600 min-w-0">
                        <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                        <span className="truncate">{supplier.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Column */}
                <div className="col-span-1 min-w-0">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    supplier.is_active 
                      ? 'bg-success-100 text-success-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {supplier.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </div>

                {/* Actions Column */}
                <div className="col-span-1">
                  <div className="flex justify-end space-x-1 xl:space-x-2">
                    <button
                      onClick={() => onToggleStatus(supplier)}
                      className={`p-1.5 xl:p-2 rounded-lg transition-colors ${
                        supplier.is_active 
                          ? 'text-success-600 hover:bg-success-50' 
                          : 'text-gray-400 hover:bg-gray-100'
                      }`}
                      title={supplier.is_active ? 'Desactivar proveedor' : 'Activar proveedor'}
                      aria-label={`${supplier.is_active ? 'Desactivar' : 'Activar'} proveedor ${supplier.supplier_name}`}
                    >
                      {supplier.is_active ? (
                        <ToggleRight className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                      ) : (
                        <ToggleLeft className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => onEdit(supplier)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar proveedor"
                      aria-label={`Editar proveedor ${supplier.supplier_name}`}
                    >
                      <Edit className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(supplier)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar proveedor"
                      aria-label={`Eliminar proveedor ${supplier.supplier_name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SupplierList;