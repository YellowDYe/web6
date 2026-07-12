import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { GroceryItem } from '../../types/groceryList';

type SortField = 'supplier_name' | 'category_name' | 'ingredient_name' | 'total_quantity' | 'ingredient_cost' | 'total_cost';
type SortDirection = 'asc' | 'desc' | null;

interface GroceryListTableProps {
  groceryItems: GroceryItem[];
  loading?: boolean;
  selectedWeekId?: string;
  selectedWeekName?: string;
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

const GroceryListTable: React.FC<GroceryListTableProps> = ({
  groceryItems,
  loading = false,
  selectedWeekId,
  selectedWeekName,
  onSort,
  sortField,
  sortDirection
}) => {
  const navigate = useNavigate();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatQuantity = (quantity: number) => {
    return `${quantity.toFixed(2)} kg`;
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    if (onSort) {
      onSort(field, direction);
    }
  };

  const showSortableHeaders = !!onSort;

  const handlePrintList = () => {
    if (selectedWeekId) {
      navigate(`/cocina/lista-compras/print/${selectedWeekId}`);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="animate-pulse">
          {[...Array(5)].map((_, index) => (
            <div key={index} className="border-b border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                    <div className="h-5 bg-gray-200 rounded w-1/3 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (groceryItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron ingredientes
        </h3>
        <p className="text-gray-600">
          No hay ingredientes que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Table Header with Print Button */}
      <div className="bg-gray-50 border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Lista de Compras
            {selectedWeekName && (
              <span className="text-sm font-normal text-gray-600 ml-2">
                - {selectedWeekName}
              </span>
            )}
          </h3>
          {selectedWeekId && groceryItems.length > 0 && (
            <button
              onClick={handlePrintList}
              className="flex items-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm"
              title="Imprimir lista de compras"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
          )}
        </div>
      </div>

      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-2">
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
                  field="category_name"
                  label="Categoría"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Categoría'
              )}
            </div>
            <div className="col-span-3">
              {showSortableHeaders ? (
                <SortableHeader
                  field="ingredient_name"
                  label="Ingrediente"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Ingrediente'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="total_quantity"
                  label="Cantidad"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Cantidad'
              )}
            </div>
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader
                  field="ingredient_cost"
                  label="Costo/Kg"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Costo/Kg'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="total_cost"
                  label="Costo Total"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Costo Total'
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ingredient List */}
      <div className="divide-y divide-gray-100 p-2 sm:p-4 md:p-6 lg:p-8">
        {groceryItems.map((item, index) => (
          <div
            key={`${item.ingredient_id}-${index}`}
            className="p-4 sm:p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    {item.ingredient_id}
                  </span>
                </div>
              </div>

              <div className="mb-3 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                  {item.ingredient_name}
                </h3>

                {/* Supplier and Category Info */}
                <div className="space-y-1 mb-3">
                  <div className="text-sm text-gray-600 min-w-0">
                    <span className="font-medium">Proveedor:</span> <span className="truncate">{item.supplier_name || 'Sin proveedor'}</span>
                  </div>
                  <div className="text-sm text-gray-600 min-w-0">
                    <span className="font-medium">Categoría:</span> <span className="truncate">{item.category_name || 'Sin categoría'}</span>
                  </div>
                </div>

                {/* Cost and Quantity Grid */}
                <div className="grid grid-cols-2 gap-4 mb-3">
                  {/* Quantity */}
                  <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                    <p className="text-sm font-bold text-blue-900">
                      {formatQuantity(item.total_quantity)}
                    </p>
                  </div>

                  {/* Total Cost */}
                  <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                    <p className="text-sm font-bold text-green-900">
                      {formatCurrency(item.total_cost)}
                    </p>
                  </div>
                </div>

                {/* Unit Cost */}
                <div className="bg-gray-50 rounded-lg p-2">
                  <div className="text-center">
                    <span className="text-xs text-gray-600">Costo por Kg:</span>
                    <p className="text-sm font-medium text-gray-900">
                      {formatCurrency(item.ingredient_cost)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-2 xl:gap-4 items-center min-w-0">
                {/* Supplier Column */}
                <div className="col-span-2 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {item.supplier_name || 'Sin proveedor'}
                  </p>
                </div>

                {/* Category Column */}
                <div className="col-span-2 min-w-0">
                  <p className="text-gray-600 text-sm truncate">
                    {item.category_name || 'Sin categoría'}
                  </p>
                </div>

                {/* Ingredient Name Column */}
                <div className="col-span-3 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {item.ingredient_name}
                  </h3>
                </div>

                {/* Quantity Column */}
                <div className="col-span-2 min-w-0">
                  <div className="bg-blue-50 rounded-lg p-2 text-center border border-blue-200">
                    <p className="text-sm font-bold text-blue-900">
                      {formatQuantity(item.total_quantity)}
                    </p>
                  </div>
                </div>

                {/* Unit Cost Column */}
                <div className="col-span-1 min-w-0">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {formatCurrency(item.ingredient_cost)}
                    </p>
                    <p className="text-xs text-gray-500">por kg</p>
                  </div>
                </div>

                {/* Total Cost Column */}
                <div className="col-span-2 min-w-0">
                  <div className="bg-green-50 rounded-lg p-2 text-center border border-green-200">
                    <p className="text-sm font-bold text-green-900">
                      {formatCurrency(item.total_cost)}
                    </p>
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

export default GroceryListTable;