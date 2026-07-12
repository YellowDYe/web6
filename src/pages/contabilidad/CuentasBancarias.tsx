import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Loader as Loader2, CircleAlert as AlertCircle, CreditCard, ArrowLeftRight } from 'lucide-react';
import { BankAccount, CreateBankAccountData } from '../../types/bankAccount';
import { TransferData } from '../../services/transferService';
import { bankAccountService } from '../../services/bankAccountService';
import { bankAccountMovementService } from '../../services/bankAccountMovementService';
import { transferService } from '../../services/transferService';
import AccountForm from '../../components/bankAccounts/AccountForm';
import DeleteConfirmDialog from '../../components/bankAccounts/DeleteConfirmDialog';
import AccountList from '../../components/bankAccounts/AccountList';
import TransferForm from '../../components/bankAccounts/TransferForm';
import ReconciliationModal from '../../components/bankAccounts/ReconciliationModal';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';
import { useAuth } from '../../hooks/useAuth';

type SortField = 'account_id' | 'account_name' | 'account_balance' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const CuentasBancarias: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [accountBalances, setAccountBalances] = useState<Record<string, number>>({});
  const [filteredAccounts, setFilteredAccounts] = useState<BankAccount[]>([]);
  const [sortedAccounts, setSortedAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<BankAccount | null>(null);
  const [isTransferFormOpen, setIsTransferFormOpen] = useState(false);
  const [isReconciliationModalOpen, setIsReconciliationModalOpen] = useState(false);
  const [accountToReconcile, setAccountToReconcile] = useState<BankAccount | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load accounts on component mount
  useEffect(() => {
    loadAccounts();
  }, []);

  // Filter and sort accounts based on search term and sort criteria
  useEffect(() => {
    let filtered: BankAccount[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = accounts;
    } else {
      filtered = accounts.filter(account =>
        account.account_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.account_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.account_description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredAccounts(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortAccounts(sorted, sortField, sortDirection);
    }
    
    setSortedAccounts(sorted);
    // Reset to first page when search changes
    setCurrentPage(1);
  }, [accounts, searchTerm, sortField, sortDirection, accountBalances]);

  // Sorting function that handles different data types
  const sortAccounts = (
    accountsToSort: BankAccount[], 
    field: SortField, 
    direction: SortDirection
  ): BankAccount[] => {
    if (!direction) return accountsToSort;

    return [...accountsToSort].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      // Handle different data types
      switch (field) {
        case 'created_at':
          // Date comparison
          aValue = new Date(a[field]).getTime();
          bValue = new Date(b[field]).getTime();
          break;
        case 'account_id':
          // Numeric comparison for IDs (extract number from BA1, BA2, etc.)
          const aNum = parseInt(a[field].replace('BA', '')) || 0;
          const bNum = parseInt(b[field].replace('BA', '')) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'account_balance':
          // Use calculated balance from accountBalances
          aValue = accountBalances[a.account_id] ?? a.initial_balance;
          bValue = accountBalances[b.account_id] ?? b.initial_balance;
          break;
        case 'account_name':
        default:
          // String comparison (case-insensitive)
          aValue = a[field].toLowerCase();
          bValue = b[field].toLowerCase();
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

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await bankAccountService.getAccounts();
      setAccounts(data);
      
      // Load current balances for all accounts
      const balances: Record<string, number> = {};
      for (const account of data) {
        try {
          const balance = await bankAccountMovementService.getCalculatedBalance(account.account_id);
          balances[account.account_id] = balance;
        } catch (err) {
          console.error(`Error loading balance for account ${account.account_id}:`, err);
          balances[account.account_id] = account.initial_balance;
        }
      }
      setAccountBalances(balances);
    } catch (err) {
      setError('Error al cargar las cuentas bancarias');
      console.error('Error loading bank accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedAccounts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentAccounts = sortedAccounts.slice(startIndex, endIndex);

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

  const handleAddAccount = () => {
    setEditingAccount(null);
    setIsFormOpen(true);
  };

  const handleEditAccount = (account: BankAccount) => {
    setEditingAccount(account);
    setIsFormOpen(true);
  };

  const handleDeleteAccount = (account: BankAccount) => {
    setAccountToDelete(account);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: CreateBankAccountData) => {
    try {
      setOperationLoading(true);
      
      if (editingAccount) {
        // Update existing account
        await bankAccountService.updateAccount(editingAccount.id, formData);
      } else {
        // Create new account
        await bankAccountService.createAccount(formData);
      }
      
      await loadAccounts(); // Refresh the list
      setIsFormOpen(false);
      setEditingAccount(null);
    } catch (err) {
      console.error('Error saving bank account:', err);
      setError('Error al guardar la cuenta bancaria');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!accountToDelete) return;

    try {
      setOperationLoading(true);
      await bankAccountService.deleteAccount(accountToDelete.id);
      await loadAccounts();
      setIsDeleteDialogOpen(false);
      setAccountToDelete(null);
    } catch (err) {
      console.error('Error deleting bank account:', err);
      setError('Error al eliminar la cuenta bancaria');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleTransferSubmit = async (transferData: TransferData) => {
    try {
      setOperationLoading(true);
      setError(null);

      const result = await transferService.createTransfer(transferData);

      setSuccessMessage(result.message);
      await loadAccounts();
      setIsTransferFormOpen(false);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error('Error creating transfer:', err);
      setError(err.message || 'Error al crear la transferencia');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleReconcileAccount = (account: BankAccount) => {
    setAccountToReconcile(account);
    setIsReconciliationModalOpen(true);
  };

  const handleReconciliationSubmit = async (newBalance: number, notes: string) => {
    if (!accountToReconcile) return;

    try {
      setOperationLoading(true);
      setError(null);

      await bankAccountService.reconcileAccount(
        accountToReconcile.account_id,
        newBalance,
        user?.id,
        notes
      );

      setSuccessMessage(
        `Cuenta ${accountToReconcile.account_name} conciliada exitosamente. Nuevo saldo: ${new Intl.NumberFormat('es-MX', {
          style: 'currency',
          currency: 'MXN'
        }).format(newBalance)}`
      );

      await loadAccounts();
      setIsReconciliationModalOpen(false);
      setAccountToReconcile(null);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error('Error reconciling account:', err);
      setError(err.message || 'Error al conciliar la cuenta');
    } finally {
      setOperationLoading(false);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4 mb-4">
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
                Gestión de Cuentas Bancarias
              </h1>
            </div>
          </div>
          <p className="text-gray-600">
            Administra y controla todas las cuentas bancarias del negocio
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8 space-y-4">
            {/* Top Row: Add Button, Transfer Button and Search */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                <button
                  onClick={handleAddAccount}
                  className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
                >
                  <Plus className="w-5 h-5" />
                  <span>Agregar Cuenta</span>
                </button>
                <button
                  onClick={() => setIsTransferFormOpen(true)}
                  className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
                  disabled={accounts.length < 2}
                  title={accounts.length < 2 ? 'Necesitas al menos 2 cuentas para realizar transferencias' : 'Transferir entre cuentas'}
                >
                  <ArrowLeftRight className="w-5 h-5" />
                  <span>Transferir</span>
                </button>
              </div>
              
              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por nombre, ID o descripción..."
                  loading={loading}
                />
              </div>
            </div>
            
            {/* Results Summary */}
            {!loading && totalItems > 0 && (
              <div className="text-sm text-gray-600">
                {searchTerm ? (
                  <>
                    Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''} 
                    {totalItems !== accounts.length && ` de ${accounts.length} cuentas`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} cuenta${totalItems !== 1 ? 's' : ''}`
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
              <span className="ml-2 text-gray-600">Cargando cuentas bancarias...</span>
            </div>
          ) : (
            <>
              {/* Account List */}
              <AccountList
                accounts={currentAccounts}
                accountBalances={accountBalances}
                onEdit={handleEditAccount}
                onDelete={handleDeleteAccount}
                onReconcile={handleReconcileAccount}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {accounts.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CreditCard className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay cuentas bancarias registradas
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Comienza agregando tu primera cuenta bancaria al sistema
                  </p>
                  <button
                    onClick={handleAddAccount}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Agregar Primera Cuenta</span>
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

      {/* Account Form Modal */}
      <AccountForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingAccount(null);
        }}
        onSubmit={handleFormSubmit}
        editingAccount={editingAccount}
        loading={operationLoading}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setAccountToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        account={accountToDelete}
        loading={operationLoading}
      />

      {/* Transfer Form Modal */}
      <TransferForm
        isOpen={isTransferFormOpen}
        onClose={() => setIsTransferFormOpen(false)}
        onSubmit={handleTransferSubmit}
        loading={operationLoading}
        accounts={accounts}
        accountBalances={accountBalances}
      />

      {/* Reconciliation Modal */}
      <ReconciliationModal
        isOpen={isReconciliationModalOpen}
        onClose={() => {
          setIsReconciliationModalOpen(false);
          setAccountToReconcile(null);
        }}
        onSubmit={handleReconciliationSubmit}
        account={accountToReconcile}
        currentBalance={accountToReconcile ? (accountBalances[accountToReconcile.account_id] ?? accountToReconcile.initial_balance) : 0}
        loading={operationLoading}
      />
    </div>
  );
};

export default CuentasBancarias;