import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Loader2,
  AlertCircle,
  Receipt
} from 'lucide-react';
import { ExpenseWithDetails } from '../../types/expense';
import { expenseService } from '../../services/expenseService';
import ExpenseList from '../../components/expenses/ExpenseList';
import DeleteConfirmDialog from '../../components/expenses/DeleteConfirmDialog';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';

type SortField = 'expense_id' | 'expense_name' | 'expense_date' | 'concept_name' | 'expense_total' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const Gastos: React.FC = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<ExpenseWithDetails[]>([]);
  const [sortedExpenses, setSortedExpenses] = useState<ExpenseWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseWithDetails | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load expenses on component mount
  useEffect(() => {
    loadExpenses();
  }, []);

  // Filter and sort expenses based on search term and sort criteria
  useEffect(() => {
    let filtered: ExpenseWithDetails[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = expenses;
    } else {
      filtered = expenses.filter(expense =>
        expense.expense_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.expense_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (expense.concept_name && expense.concept_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (expense.supplier_name && expense.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    setFilteredExpenses(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortExpenses(sorted, sortField, sortDirection);
    }
    
    setSortedExpenses(sorted);
    // Reset to first page when search changes
    setCurrentPage(1);
  }, [expenses, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortExpenses = (
    expensesToSort: ExpenseWithDetails[], 
    field: SortField, 
    direction: SortDirection
  ): ExpenseWithDetails[] => {
    if (!direction) return expensesToSort;

    return [...expensesToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'created_at':
        case 'expense_date':
          // Date comparison
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
          break;
        case 'expense_id':
          // Numeric comparison for IDs (extract number from EX1, EX2, etc.)
          const aNum = parseInt(aValue.replace('EX', '')) || 0;
          const bNum = parseInt(bValue.replace('EX', '')) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'expense_total':
          // Numeric comparison
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
          break;
        case 'expense_name':
        case 'concept_name':
        default:
          // String comparison (case-insensitive)
          aValue = (aValue || '').toLowerCase();
          bValue = (bValue || '').toLowerCase();
          break;
      }

      // Compare values
      let comparison = 0;
      if (aValue > bValue) {
        comparison = 1;
      } else if (aValue < bValue) {
        comparison = -1;
      }

      // Apply sort direction
      return direction === 'desc' ? comparison * -1 : comparison;
    });
  };

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await expenseService.getExpenses();
      setExpenses(data);
    } catch (err) {
      setError('Error al cargar los gastos');
      console.error('Error loading expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedExpenses.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentExpenses = sortedExpenses.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    setSortField(field);
    setSortDirection(direction);
    setCurrentPage(1); // Reset to first page when sorting
  };

  const handleBackClick = () => {
    navigate('/contabilidad');
  };

  const handleAddExpense = () => {
    navigate('/contabilidad/gastos/agregar');
  };

  const handleEditExpense = (expense: ExpenseWithDetails) => {
    navigate(`/contabilidad/gastos/editar/${expense.id}`);
  };

  const handleDeleteExpense = (expense: ExpenseWithDetails) => {
    setExpenseToDelete(expense);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;

    try {
      setOperationLoading(true);
      await expenseService.deleteExpense(expenseToDelete.id);
      await loadExpenses(); // Refresh the list
      setIsDeleteDialogOpen(false);
      setExpenseToDelete(null);
    } catch (err) {
      console.error('Error deleting expense:', err);
      setError('Error al eliminar el gasto');
    } finally {
      setOperationLoading(false);
    }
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
                aria-label="Volver a Contabilidad"
                title="Volver a Contabilidad"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                  Gestión de Gastos
                </h1>
                <p className="text-gray-600 mt-1">
                  Control y análisis de todos los gastos operativos del negocio
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8 space-y-4">
            {/* Top Row: Add Button and Search */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <button
                onClick={handleAddExpense}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>Agregar Gasto</span>
              </button>
              
              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por descripción, concepto, proveedor..."
                  loading={loading}
                />
              </div>
            </div>
            
            {/* Results Summary */}
            {!loading && (
              <div className="text-sm text-gray-600">
                {searchTerm ? (
                  <>
                    Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''} 
                    {totalItems !== expenses.length && ` de ${expenses.length} gastos`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} gasto${totalItems !== 1 ? 's' : ''}`
                )}
              </div>
            )}
          </div>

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
              <span className="ml-2 text-gray-600">Cargando gastos...</span>
            </div>
          ) : (
            <>
              {/* Expense List */}
              <ExpenseList
                expenses={currentExpenses}
                onEdit={handleEditExpense}
                onDelete={handleDeleteExpense}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {expenses.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Receipt className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay gastos registrados
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Comienza agregando tu primer gasto al sistema
                  </p>
                  <button
                    onClick={handleAddExpense}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Agregar Primer Gasto</span>
                  </button>
                </div>
              )}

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

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setExpenseToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        expense={expenseToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Gastos;