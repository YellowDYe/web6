import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard as Edit, Trash2, CreditCard, Calendar, ChevronUp, ChevronDown, ChevronsUpDown, DollarSign, RefreshCw } from 'lucide-react';
import { BankAccount } from '../../types/bankAccount';
import { formatDateWithoutTimezone } from '../../utils/dateFormatting';

type SortField = 'account_id' | 'account_name' | 'account_balance' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

interface AccountListProps {
  accounts: BankAccount[];
  accountBalances: Record<string, number>;
  onEdit: (account: BankAccount) => void;
  onDelete: (account: BankAccount) => void;
  onReconcile?: (account: BankAccount) => void;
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
      // Toggle direction if same field
      const newDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      onSort(field, newDirection);
    } else {
      // Start with ascending if different field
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

const AccountList: React.FC<AccountListProps> = ({
  accounts,
  accountBalances,
  onEdit,
  onDelete,
  onReconcile,
  loading = false,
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

  const getBalanceColor = (balance: number) => {
    if (balance > 0) return 'text-success-600';
    if (balance < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getCurrentBalance = (account: BankAccount) => {
    return accountBalances[account.account_id] ?? account.initial_balance;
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

  if (accounts.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <CreditCard className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron cuentas bancarias
        </h3>
        <p className="text-gray-600">
          No hay cuentas que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden xl:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-10 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader
                  field="account_id"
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
                  field="account_name"
                  label="Nombre de la Cuenta"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Nombre de la Cuenta'
              )}
            </div>
            <div className="col-span-3">
              <span>Descripción</span>
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="account_balance"
                  label="Saldo"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Saldo'
              )}
            </div>
            <div className="col-span-1 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Account List */}
      <div className="divide-y divide-gray-100">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="md:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-1.5 rounded-lg flex-shrink-0">
                    <CreditCard className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {account.account_id}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {onReconcile && (
                    <button
                      onClick={() => onReconcile(account)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                      title="Conciliar cuenta"
                      aria-label={`Conciliar cuenta ${account.account_name}`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => onEdit(account)}
                    className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
                    title="Editar cuenta"
                    aria-label={`Editar cuenta ${account.account_name}`}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDelete(account)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title="Eliminar cuenta"
                    aria-label={`Eliminar cuenta ${account.account_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="mb-3">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {account.account_name}
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed mb-2">
                  {account.account_description}
                </p>
                <p className={`text-lg font-bold ${getBalanceColor(getCurrentBalance(account))}`}>
                  {formatCurrency(getCurrentBalance(account))}
                </p>
              </div>
              
              <div className="flex items-center text-xs text-gray-500">
                <Calendar className="w-3 h-3 mr-1.5" />
                <span>Creado: {formatDateWithoutTimezone(account.created_at)}</span>
              </div>
            </div>

            {/* Tablet Layout */}
            <div className="hidden md:block lg:hidden">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <CreditCard className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                          {account.account_id}
                        </span>
                      </div>
                      <button
                        onClick={() => navigate(`/contabilidad/cuentas-bancarias/${account.account_id}`)}
                        className="text-lg font-semibold text-gray-900 hover:text-primary-600 transition-colors text-left"
                      >
                        {account.account_name}
                      </button>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {account.account_description}
                      </p>
                      <div className="mt-2 space-y-1">
                        <p className={`text-sm font-medium ${getBalanceColor(getCurrentBalance(account))}`}>
                          Saldo actual: {formatCurrency(getCurrentBalance(account))}
                        </p>
                        <p className="text-xs text-gray-500">
                          Saldo inicial: {formatCurrency(account.initial_balance)}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    {onReconcile && (
                      <button
                        onClick={() => onReconcile(account)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Conciliar cuenta"
                        aria-label={`Conciliar cuenta ${account.account_name}`}
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onEdit(account)}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar cuenta"
                      aria-label={`Editar cuenta ${account.account_name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(account)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar cuenta"
                      aria-label={`Eliminar cuenta ${account.account_name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden xl:block">
              <div className="grid grid-cols-10 gap-4 items-center">
                {/* ID Column */}
                <div className="col-span-1">
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    {account.account_id}
                  </span>
                </div>

                {/* Account Name Column */}
                <div className="col-span-3">
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <CreditCard className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <button
                        onClick={() => navigate(`/contabilidad/cuentas-bancarias/${account.account_id}`)}
                        className="font-semibold text-gray-900 hover:text-primary-600 transition-colors text-left"
                      >
                        {account.account_name}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Description Column */}
                <div className="col-span-3">
                  <p className="text-gray-600 text-sm leading-relaxed line-clamp-2">
                    {account.account_description}
                  </p>
                </div>

                {/* Balance Column */}
                <div className="col-span-2">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <p className={`text-sm font-medium ${getBalanceColor(getCurrentBalance(account))}`}>
                        {formatCurrency(getCurrentBalance(account))}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">
                      Inicial: {formatCurrency(account.initial_balance)}
                    </p>
                  </div>
                </div>

                {/* Actions Column */}
                <div className="col-span-1">
                  <div className="flex justify-end space-x-2">
                    {onReconcile && (
                      <button
                        onClick={() => onReconcile(account)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Conciliar cuenta"
                        aria-label={`Conciliar cuenta ${account.account_name}`}
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onEdit(account)}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar cuenta"
                      aria-label={`Editar cuenta ${account.account_name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(account)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar cuenta"
                      aria-label={`Eliminar cuenta ${account.account_name}`}
                    >
                      <Trash2 className="w-4 h-4" />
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

export default AccountList;