import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Loader2,
  AlertCircle,
  DollarSign
} from 'lucide-react';
import { IncomeWithDetails } from '../../../types/income';
import { BankAccount } from '../../../types/bankAccount';
import { incomeService } from '../../../services/incomeService';
import { bankAccountService } from '../../../services/bankAccountService';
import IncomeList from '../../../components/incomes/IncomeList';
import SimpleIncomeForm from '../../../components/incomes/SimpleIncomeForm';
import DeleteConfirmDialog from '../../../components/incomes/DeleteConfirmDialog';
import Pagination from '../../../components/ingredientCategories/Pagination';
import SearchFilter from '../../../components/ingredientCategories/SearchFilter';

const IngresosSimples: React.FC = () => {
  const navigate = useNavigate();
  const [incomes, setIncomes] = useState<IncomeWithDetails[]>([]);
  const [filteredIncomes, setFilteredIncomes] = useState<IncomeWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeWithDetails | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [incomeToDelete, setIncomeToDelete] = useState<IncomeWithDetails | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let filtered: IncomeWithDetails[];

    if (!searchTerm.trim()) {
      filtered = incomes;
    } else {
      filtered = incomes.filter(income =>
        income.income_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        income.income_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (income.bank_account_name && income.bank_account_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredIncomes(filtered);
    setCurrentPage(1);
  }, [incomes, searchTerm]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [incomesData, accountsData] = await Promise.all([
        incomeService.getIncomes(),
        bankAccountService.getAccounts()
      ]);
      setIncomes(incomesData);
      setAccounts(accountsData);
    } catch (err) {
      setError('Error al cargar los ingresos');
      console.error('Error loading incomes:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = filteredIncomes.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentIncomes = filteredIncomes.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleBackClick = () => {
    navigate('/contabilidad/ingresos');
  };

  const handleAddIncome = () => {
    setEditingIncome(null);
    setIsFormOpen(true);
  };

  const handleEditIncome = (income: IncomeWithDetails) => {
    setEditingIncome(income);
    setIsFormOpen(true);
  };

  const handleDeleteIncome = (income: IncomeWithDetails) => {
    setIncomeToDelete(income);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: any) => {
    try {
      setOperationLoading(true);

      if (editingIncome) {
        await incomeService.updateIncome(editingIncome.id, formData);
        setSuccessMessage('Ingreso actualizado exitosamente');
      } else {
        await incomeService.createIncome(formData);
        setSuccessMessage('Ingreso registrado exitosamente');
      }

      await loadData();
      setIsFormOpen(false);
      setEditingIncome(null);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err) {
      console.error('Error saving income:', err);
      setError('Error al guardar el ingreso');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!incomeToDelete) return;

    try {
      setOperationLoading(true);
      await incomeService.deleteIncome(incomeToDelete.id);
      setSuccessMessage('Ingreso eliminado exitosamente');
      await loadData();
      setIsDeleteDialogOpen(false);
      setIncomeToDelete(null);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err) {
      console.error('Error deleting income:', err);
      setError('Error al eliminar el ingreso');
    } finally {
      setOperationLoading(false);
    }
  };

  const getTotalIncome = () => {
    return filteredIncomes.reduce((sum, income) => sum + income.income_amount, 0);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBackClick}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                aria-label="Volver a Ingresos"
                title="Volver a Ingresos"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                  Ingresos Simples
                </h1>
                <p className="text-gray-600 mt-1">
                  Administra ingresos directos que no provienen de ventas
                </p>
              </div>
            </div>
          </div>

          {/* Summary Card */}
          {!loading && incomes.length > 0 && (
            <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-4 mt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-500 p-2 rounded-lg">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-green-800">
                      Total de Ingresos Simples
                    </h4>
                    <p className="text-2xl font-bold text-green-900 font-poppins">
                      {formatCurrency(getTotalIncome())}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-700">
                    {filteredIncomes.length} registro{filteredIncomes.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <button
                onClick={handleAddIncome}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>Registrar Ingreso</span>
              </button>

              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por ID, descripción..."
                  loading={loading}
                />
              </div>
            </div>

            {!loading && (
              <div className="text-sm text-gray-600">
                {searchTerm ? (
                  <>
                    Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''}
                    {totalItems !== incomes.length && ` de ${incomes.length} ingresos`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} ingreso${totalItems !== 1 ? 's' : ''} simple${totalItems !== 1 ? 's' : ''}`
                )}
              </div>
            )}
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando ingresos...</span>
            </div>
          ) : (
            <>
              <IncomeList
                incomes={currentIncomes}
                onEdit={handleEditIncome}
                onDelete={handleDeleteIncome}
                loading={loading}
              />

              {/* Pagination */}
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  onItemsPerPageChange={handleItemsPerPageChange}
                  loading={loading}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Income Form Modal */}
      <SimpleIncomeForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingIncome(null);
        }}
        onSubmit={handleFormSubmit}
        editingIncome={editingIncome}
        loading={operationLoading}
        accounts={accounts}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setIncomeToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        income={incomeToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default IngresosSimples;
