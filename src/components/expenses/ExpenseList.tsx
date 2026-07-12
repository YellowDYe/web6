import React from 'react';
import { Edit, Trash2, Receipt, Calendar, ChevronUp, ChevronDown, ChevronsUpDown, DollarSign, FileText, Building, Tag } from 'lucide-react';
import { ExpenseWithDetails } from '../../types/expense';

type SortField = 'expense_id' | 'expense_name' | 'expense_date' | 'concept_name' | 'expense_total' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

interface ExpenseListProps {
  expenses: ExpenseWithDetails[];
  onEdit: (expense: ExpenseWithDetails) => void;
  onDelete: (expense: ExpenseWithDetails) => void;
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

const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  onEdit,
  onDelete,
  loading = false,
  onSort,
  sortField,
  sortDirection
}) => {
  const formatDate = (dateString: string) => {
    // Parse date as local date to avoid timezone shifts
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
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

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Receipt className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron gastos
        </h3>
        <p className="text-gray-600">
          No hay gastos que coincidan con los criterios de búsqueda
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
                  field="expense_id"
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
                  field="expense_name"
                  label="Descripción"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Descripción'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="expense_date"
                  label="Fecha"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Fecha'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="concept_name"
                  label="Concepto"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Concepto'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="expense_total"
                  label="Total"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Total'
              )}
            </div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Expense List */}
      <div className="divide-y divide-gray-100">
        {expenses.map((expense) => (
          <div
            key={expense.id}
            className="p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                    <Receipt className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {expense.expense_id}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onEdit(expense)}
                    className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Editar gasto"
                    aria-label={`Editar gasto ${expense.expense_name}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(expense)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Eliminar gasto"
                    aria-label={`Eliminar gasto ${expense.expense_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-3 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                  {expense.expense_name}
                </h3>

                {/* Expense Info */}
                <div className="space-y-1 mb-3">
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Calendar className="w-3 h-3 mr-2" />
                    <span className="truncate">{formatDate(expense.expense_date)}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Tag className="w-3 h-3 mr-2" />
                    <span className="truncate">{expense.concept_name || 'Sin concepto'}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Building className="w-3 h-3 mr-2" />
                    <span className="truncate">{expense.supplier_name || 'Sin proveedor'}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-900 font-semibold min-w-0">
                    <DollarSign className="w-3 h-3 mr-2" />
                    <span className="truncate">{formatCurrency(expense.expense_total)}</span> {/* Display expense_total */}
                  </div>
                </div>

                {/* Invoice indicator */}
                {expense.expense_invoice && (
                  <div className="mb-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      <FileText className="w-3 h-3 mr-1" />
                      Con factura
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center text-xs text-gray-500">
                <Calendar className="w-3 h-3 mr-1" />
                <span>Registrado: {formatDate(expense.created_at)}</span>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-12 gap-2 xl:gap-4 items-center min-w-0">
                {/* ID Column */}
                <div className="col-span-1 min-w-0">
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    {expense.expense_id}
                  </span>
                </div>

                {/* Description Column */}
                <div className="col-span-3 min-w-0">
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <Receipt className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {expense.expense_name}
                      </h3>
                      {expense.expense_invoice && (
                        <div className="flex items-center mt-1">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            <FileText className="w-3 h-3 mr-1" />
                            Con factura
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Date Column */}
                <div className="col-span-2 min-w-0">
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-1" />
                    <span className="truncate">{formatDate(expense.expense_date)}</span>
                  </div>
                </div>

                {/* Concept Column */}
                <div className="col-span-2 min-w-0">
                  <div className="flex items-center text-sm text-gray-600">
                    <Tag className="w-3 h-3 mr-1" />
                    <span className="truncate">{expense.concept_name || 'Sin concepto'}</span>
                  </div>
                  {expense.supplier_name && (
                    <div className="flex items-center text-xs text-gray-500 mt-1">
                      <Building className="w-3 h-3 mr-1" />
                      <span className="truncate">{expense.supplier_name}</span>
                    </div>
                  )}
                </div>

                {/* Total Column */}
                <div className="col-span-2 min-w-0">
                  <p className="text-lg font-semibold text-gray-900 truncate"> {/* Display expense_total */}
                    {formatCurrency(expense.expense_total)}
                  </p>
                  {expense.expense_iva > 0 && ( /* Display expense_iva */
                    <div className="text-xs text-gray-500 space-y-0.5"> 
                      <div>IVA: {formatCurrency(expense.expense_iva)}</div> 
                    </div>
                  )}
                </div>

                {/* Actions Column */}
                <div className="col-span-2">
                  <div className="flex justify-end space-x-1 xl:space-x-2">
                    <button
                      onClick={() => onEdit(expense)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar gasto"
                      aria-label={`Editar gasto ${expense.expense_name}`}
                    >
                      <Edit className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(expense)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar gasto"
                      aria-label={`Eliminar gasto ${expense.expense_name}`}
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

export default ExpenseList;