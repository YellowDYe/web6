import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Settings, Scale, ChevronUp, ChevronDown, ChevronsUpDown, Printer } from 'lucide-react';
import { PrepItem } from '../../types/prepList';

type SortField = 'ingredient_name' | 'cooking_step_name' | 'total_quantity' | 'category_name' | 'supplier_name';
type SortDirection = 'asc' | 'desc' | null;

interface PrepListTableProps {
  prepItems: PrepItem[];
  loading?: boolean;
  onSort?: (field: SortField, direction: SortDirection) => void;
  sortField?: SortField | null;
  sortDirection?: SortDirection;
  selectedWeekName?: string;
  selectedWeekId?: string;
  handlePrintList?: () => void;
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

const PrepListTable: React.FC<PrepListTableProps> = ({
  prepItems,
  loading = false,
  onSort,
  sortField,
  sortDirection,
  selectedWeekName,
  selectedWeekId,
  handlePrintList
}) => {
  const navigate = useNavigate();

  const formatQuantity = (quantity: number, unit?: string) => {
    // Trim unit and fallback to 'kg' if missing
    const resolvedUnit = unit?.trim() || 'kg';
    return `${quantity.toFixed(2)} ${resolvedUnit}`;
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    if (onSort) {
      onSort(field, direction);
    }
  };

  const showSortableHeaders = !!onSort;

  const handlePrintListInternal = () => {
    if (selectedWeekId) {
      navigate(`/cocina/prep/print/${selectedWeekId}`);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse">
        {[...Array(8)].map((_, index) => (
          <div key={index} className="border-b border-gray-100 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 flex-1">
                <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </div>
              </div>
              <div className="text-right">
                <div className="h-5 bg-gray-200 rounded w-16 mb-1"></div>
                <div className="h-4 bg-gray-200 rounded w-12"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (prepItems.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Settings className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No hay procesos de preparación para esta semana
        </h3>
        <p className="text-gray-600">
          No se encontraron procesos de preparación en las recetas de la semana seleccionada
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
            Lista de Preparación (Prep)
            {selectedWeekName && (
              <span className="text-sm font-normal text-gray-600 ml-2">
                - {selectedWeekName}
              </span>
            )}
          </h3>
          {selectedWeekId && prepItems.length > 0 && (
            <button
              onClick={handlePrintListInternal}
              className="flex items-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm"
              title="Imprimir lista de preparación"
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
            <div className="col-span-2">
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
                  field="cooking_step_name"
                  label="Proceso de Cocción"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Proceso de Cocción'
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
            <div className="col-span-4">
              Descripción
            </div>
          </div>
        </div>
      </div>

      {/* Prep Items List */}
      <div className="divide-y divide-gray-100 p-2 sm:p-4 md:p-6 lg:p-8">
        {prepItems.map((item, index) => (
          <div
            key={`${item.ingredient_id}-${item.cooking_step_id}-${index}`}
            className="p-4 sm:p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-gray-900 mb-0.5 truncate">
                      {item.ingredient_name}
                    </h3>
                    <p className="text-sm text-gray-600 mb-0.5">
                      {item.category_name || 'Sin categoría'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="mb-3">
                <div className="mb-2">
                  <h4 className="text-sm font-medium text-gray-900">
                    {item.cooking_step_name}
                  </h4>
                </div>
                <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                  {item.cooking_step_description}
                </p>
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <p className="text-sm font-bold text-blue-900">
                    {formatQuantity(item.total_quantity, item.unit)}
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-2 xl:gap-4 items-center min-w-0">
                {/* Category Column */}
                <div className="col-span-2 min-w-0">
                  <p className="text-gray-600 text-sm truncate">
                    {item.category_name || 'Sin categoría'}
                  </p>
                </div>

                {/* Ingredient Name Column */}
                <div className="col-span-2 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {item.ingredient_name}
                  </h3>
                </div>

                {/* Cooking Step Column */}
                <div className="col-span-2 min-w-0">
                  <h4 className="font-semibold text-gray-900 truncate">
                    {item.cooking_step_name}
                  </h4>
                </div>

                {/* Quantity Column */}
                <div className="col-span-2 min-w-0">
                  <div className="bg-blue-50 rounded-lg p-2 text-center border border-blue-200">
                    <p className="text-sm font-bold text-blue-900">
                      {formatQuantity(item.total_quantity, item.unit)}
                    </p>
                  </div>
                </div>

                {/* Description Column */}
                <div className="col-span-4 min-w-0">
                  <p className="text-gray-600 text-sm line-clamp-3 leading-relaxed break-words" title={item.cooking_step_description}>
                    {item.cooking_step_description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PrepListTable;