import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, TrendingUp, TrendingDown, Calendar, ListFilter as Filter, Search, Download, Loader as Loader2, CircleAlert as AlertCircle, DollarSign, FileText, Receipt, RefreshCw, History } from 'lucide-react';
import { BankAccountDetails, BankAccountMovement, DateFilterOption, DateRange } from '../types/bankAccountMovement';
import { BankAccountReconciliation } from '../types/bankAccountReconciliation';
import { bankAccountMovementService } from '../services/bankAccountMovementService';
import { bankAccountService } from '../services/bankAccountService';
import { bankAccountReconciliationService } from '../services/bankAccountReconciliationService';
import BankAccountMovementList from '../components/bankAccountMovements/BankAccountMovementList';
import DateFilterSelector from '../components/bankAccountMovements/DateFilterSelector';
import MovementSummaryCards from '../components/bankAccountMovements/MovementSummaryCards';
import ReconciliationModal from '../components/bankAccounts/ReconciliationModal';
import ReconciliationHistory from '../components/bankAccounts/ReconciliationHistory';
import Pagination from '../components/ingredientCategories/Pagination';
import { useAuth } from '../hooks/useAuth';
import { formatDateForCSV } from '../utils/dateFormatting';

const BankAccountDetail: React.FC = () => {
  const navigate = useNavigate();
  const { accountId } = useParams<{ accountId: string }>();
  const { user } = useAuth();

  const [accountDetails, setAccountDetails] = useState<BankAccountDetails | null>(null);
  const [filteredMovements, setFilteredMovements] = useState<BankAccountMovement[]>([]);
  const [reconciliations, setReconciliations] = useState<BankAccountReconciliation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isReconciliationModalOpen, setIsReconciliationModalOpen] = useState(false);
  const [reconciliationLoading, setReconciliationLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  
  // Filter state
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('this_month');
  const [customRange, setCustomRange] = useState<DateRange>({
    start_date: '',
    end_date: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  useEffect(() => {
    if (accountId) {
      loadAccountDetails();
      loadReconciliationHistory();
    }
  }, [accountId, dateFilter, customRange]);

  const loadAccountDetails = async () => {
    if (!accountId) return;

    try {
      setLoading(true);
      setError(null);

      const details = await bankAccountMovementService.getAccountDetails(
        accountId,
        dateFilter,
        dateFilter === 'custom' ? customRange : undefined
      );
      setAccountDetails(details);
    } catch (err) {
      console.error('Error loading account details:', err);
      setError('Error al cargar los detalles de la cuenta');
    } finally {
      setLoading(false);
    }
  };

  const loadReconciliationHistory = async () => {
    if (!accountId) return;

    try {
      const history = await bankAccountReconciliationService.getReconciliationHistory(accountId, 10);
      setReconciliations(history.reconciliations);
    } catch (err) {
      console.error('Error loading reconciliation history:', err);
    }
  };

  const handleReconcileClick = () => {
    setIsReconciliationModalOpen(true);
  };

  const handleReconciliationSubmit = async (newBalance: number, notes: string) => {
    if (!accountId || !accountDetails) return;

    if (!user) {
      setError('Debes estar autenticado para conciliar la cuenta');
      return;
    }

    try {
      setReconciliationLoading(true);
      setError(null);

      await bankAccountService.reconcileAccount(accountId, newBalance, user.id, notes);

      setSuccessMessage(
        `Cuenta conciliada exitosamente. Nuevo saldo: ${formatCurrency(newBalance)}`
      );

      await loadAccountDetails();
      await loadReconciliationHistory();
      setIsReconciliationModalOpen(false);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error('Error reconciling account:', err);
      setError(err.message || 'Error al conciliar la cuenta');
    } finally {
      setReconciliationLoading(false);
    }
  };

  useEffect(() => {
    if (accountDetails) {
      filterMovements();
    }
  }, [accountDetails, searchTerm]);

  const filterMovements = () => {
    if (!accountDetails) return;

    let filtered = accountDetails.movements;

    if (searchTerm.trim()) {
      filtered = filtered.filter(movement =>
        movement.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        movement.source_id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredMovements(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleDateFilterChange = (filter: DateFilterOption, range?: DateRange) => {
    setDateFilter(filter);
    if (range) {
      setCustomRange(range);
    }
    setCurrentPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleBackClick = () => {
    navigate('/contabilidad/cuentas-bancarias');
  };

  const handleExportCSV = () => {
    if (!filteredMovements || filteredMovements.length === 0) {
      alert('No hay datos disponibles para exportar');
      return;
    }

    try {
      const csvContent = createCSVContent();
      const utf8BOM = '\uFEFF';
      const csvWithBOM = utf8BOM + csvContent;
      
      const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        const filename = `movimientos_${accountDetails?.account.account_id}_${new Date().toISOString().split('T')[0]}.csv`;
        link.setAttribute('download', filename);
        
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Error al exportar los datos. Por favor, inténtalo de nuevo.');
    }
  };

  const createCSVContent = (): string => {
    const headers = [
      'Fecha',
      'Descripción',
      'Tipo',
      'Fuente',
      'ID Fuente',
      'Monto',
      'Saldo Después del Movimiento'
    ];

    const escapeCSV = (value: string | number | null | undefined): string => {
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    const formatCurrencyForCSV = (amount: number): string => {
      return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
      }).format(amount);
    };

    const getTypeLabel = (type: string): string => {
      return type === 'income' ? 'Ingreso' : 'Gasto';
    };

    const getSourceLabel = (sourceType: string): string => {
      return sourceType === 'invoice' ? 'Factura' : 'Gasto';
    };

    const rows = filteredMovements.map(movement => [
      escapeCSV(formatDateForCSV(movement.date)),
      escapeCSV(movement.description),
      escapeCSV(getTypeLabel(movement.type)),
      escapeCSV(getSourceLabel(movement.source_type)),
      escapeCSV(movement.source_id),
      escapeCSV(formatCurrencyForCSV(movement.amount)),
      escapeCSV(movement.balance_after_movement !== undefined
        ? formatCurrencyForCSV(movement.balance_after_movement)
        : 'N/A')
    ]);

    const csvLines = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ];

    return csvLines.join('\n');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  // Calculate pagination
  const totalItems = filteredMovements.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentMovements = filteredMovements.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando detalles de la cuenta...</span>
        </div>
      </div>
    );
  }

  if (error || !accountDetails) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'Cuenta no encontrada'}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Cuentas Bancarias
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBackClick}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                aria-label="Volver a Cuentas Bancarias"
                title="Volver a Cuentas Bancarias"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-4">
                <div className="bg-primary-100 p-3 rounded-xl">
                  <CreditCard className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                    {accountDetails.account.account_name}
                  </h1>
                  <p className="text-sm sm:text-base text-gray-600 mt-1">
                    {accountDetails.account.account_id} • Saldo actual: {formatCurrency(accountDetails.current_balance)}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl font-medium transition-colors flex items-center space-x-2"
              >
                <History className="w-4 h-4" />
                <span className="hidden sm:inline">Historial</span>
              </button>
              <button
                onClick={handleReconcileClick}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl font-medium transition-colors flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span className="hidden sm:inline">Conciliar</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full space-y-8">
          {/* Success Message */}
          {successMessage && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {/* Reconciliation History */}
          {showHistory && (
            <ReconciliationHistory
              reconciliations={reconciliations}
              loading={false}
            />
          )}

          {/* Summary Cards */}
          <MovementSummaryCards
            summary={accountDetails.summary}
            currentBalance={accountDetails.current_balance}
          />

          {/* Filters and Controls */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="bg-secondary-100 p-2 rounded-lg">
                <Filter className="w-5 h-5 text-secondary-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                Filtros y Búsqueda
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Date Filter */}
              <div className="lg:col-span-2">
                <DateFilterSelector
                  selectedFilter={dateFilter}
                  customRange={customRange}
                  onFilterChange={handleDateFilterChange}
                  disabled={loading}
                />
              </div>

              {/* Search and Export */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Buscar Movimientos
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Buscar por descripción o ID..."
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                      disabled={loading}
                    />
                  </div>
                </div>

                <button
                  onClick={handleExportCSV}
                  disabled={loading || filteredMovements.length === 0}
                  className="w-full bg-success-500 hover:bg-success-600 text-white px-4 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar CSV</span>
                </button>
              </div>
            </div>

            {/* Results Summary */}
            {!loading && (
              <div className="mt-4 text-sm text-gray-600">
                {searchTerm ? (
                  <>
                    Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''} 
                    {totalItems !== accountDetails.movements.length && ` de ${accountDetails.movements.length} movimientos`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} movimiento${totalItems !== 1 ? 's' : ''}`
                )}
              </div>
            )}
          </div>

          {/* Movements List */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 font-poppins">
                  Historial de Movimientos
                </h3>
                <div className="text-sm text-gray-600">
                  {totalItems} movimiento{totalItems !== 1 ? 's' : ''}
                </div>
              </div>
            </div>

            <BankAccountMovementList 
              movements={currentMovements}
              loading={loading}
            />

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-6 border-t border-gray-200">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  onItemsPerPageChange={handleItemsPerPageChange}
                  loading={loading}
                />
              </div>
            )}
          </div>

          {/* Empty State */}
          {!loading && filteredMovements.length === 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No hay movimientos
              </h3>
              <p className="text-gray-600">
                {searchTerm 
                  ? 'No se encontraron movimientos que coincidan con la búsqueda'
                  : 'No hay movimientos registrados para el período seleccionado'
                }
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reconciliation Modal */}
      <ReconciliationModal
        isOpen={isReconciliationModalOpen}
        onClose={() => setIsReconciliationModalOpen(false)}
        onSubmit={handleReconciliationSubmit}
        account={accountDetails.account}
        currentBalance={accountDetails.current_balance}
        loading={reconciliationLoading}
      />
    </div>
  );
};

export default BankAccountDetail;