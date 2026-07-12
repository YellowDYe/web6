import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Loader as Loader2, CircleAlert as AlertCircle, UserPlus } from 'lucide-react';
import { CustomerWithDetails, CreateCustomerData } from '../types/customer';
import { customerService } from '../services/customerService';
import { manychatService } from '../services/manychatService';
import CustomerForm from '../components/customers/CustomerForm';
import CustomerViewModal from '../components/customers/CustomerViewModal';
import DeleteConfirmDialog from '../components/customers/DeleteConfirmDialog';
import CustomerList from '../components/customers/CustomerList';
import CustomerOrderHistoryModal from '../components/customers/CustomerOrderHistoryModal';
import Pagination from '../components/ingredientCategories/Pagination';
import SearchFilter from '../components/ingredientCategories/SearchFilter';

type SortField = 'customer_id' | 'customer_name' | 'customer_email' | 'customer_phone' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const Clientes: React.FC = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerWithDetails[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithDetails[]>([]);
  const [sortedCustomers, setSortedCustomers] = useState<CustomerWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerWithDetails | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<CustomerWithDetails | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<CustomerWithDetails | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState<CustomerWithDetails | null>(null);
  const [manychatLoading, setManychatLoading] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load customers on component mount
  useEffect(() => {
    loadCustomers();
  }, []);

  // Filter and sort customers based on search term and sort criteria
  useEffect(() => {
    let filtered: CustomerWithDetails[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = customers;
    } else {
      filtered = customers.filter(customer =>
        customer.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_lastname.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_colonia.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customer_delegacion.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredCustomers(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortCustomers(sorted, sortField, sortDirection);
    }
    
    setSortedCustomers(sorted);
    // Reset to first page when search changes
    setCurrentPage(1);
  }, [customers, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortCustomers = (
    customersToSort: CustomerWithDetails[], 
    field: SortField, 
    direction: SortDirection
  ): CustomerWithDetails[] => {
    if (!direction) return customersToSort;

    return [...customersToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'created_at':
          // Date comparison
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
          break;
        case 'customer_id':
          // Numeric comparison for IDs (extract number from C1, C2, etc.)
          const aNum = parseInt(aValue.replace('CUST-', '')) || 0;
          const bNum = parseInt(bValue.replace('CUST-', '')) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'customer_name':
        case 'customer_email':
        case 'customer_phone':
        default:
          // String comparison (case-insensitive)
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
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

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await customerService.getCustomers();
      setCustomers(data);
    } catch (err) {
      setError('Error al cargar los clientes');
      console.error('Error loading customers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedCustomers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentCustomers = sortedCustomers.slice(startIndex, endIndex);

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

  const handleAddCustomer = () => {
    navigate('/clientes/nuevo');
  };

  const handleViewCustomer = (customer: CustomerWithDetails) => {
    setViewingCustomer(customer);
    setIsViewModalOpen(true);
  };

  const handleEditCustomer = (customer: CustomerWithDetails) => {
    navigate(`/clientes/editar/${customer.id}`);
  };

  const handleDeleteCustomer = (customer: CustomerWithDetails) => {
    setCustomerToDelete(customer);
    setIsDeleteDialogOpen(true);
  };

  const handleHistoryCustomer = (customer: CustomerWithDetails) => {
    setHistoryCustomer(customer);
    setIsHistoryModalOpen(true);
  };

  const handleCreateManychat = async (customer: CustomerWithDetails) => {
    try {
      setManychatLoading(customer.id);
      setError(null);
      const countryCode = (customer.country_code || '52').replace('+', '');
      const phone = `${countryCode}${customer.customer_phone.replace(/\D/g, '')}`;
      await manychatService.createContactAndTag(
        phone,
        customer.customer_name,
        customer.customer_lastname
      );
      alert(`Contacto creado exitosamente en ManyChat para ${customer.customer_name} ${customer.customer_lastname}`);
    } catch (err: any) {
      console.error('Error creating ManyChat contact:', err);
      setError(err.message || 'Error al crear contacto en ManyChat');
    } finally {
      setManychatLoading(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!customerToDelete) return;

    try {
      setOperationLoading(true);
      await customerService.deleteCustomer(customerToDelete.id);
      await loadCustomers(); // Refresh the list
      setIsDeleteDialogOpen(false);
      setCustomerToDelete(null);
    } catch (err) {
      console.error('Error deleting customer:', err);
      setError('Error al eliminar el cliente');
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
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                Gestión de Clientes
              </h1>
              <p className="text-gray-600 mt-1">
                Gestiona perfiles de clientes y su historial completo
              </p>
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
                onClick={handleAddCustomer}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>Agregar Cliente</span>
              </button>
              
              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por nombre, email, teléfono..."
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
                    {totalItems !== customers.length && ` de ${customers.length} clientes`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} cliente${totalItems !== 1 ? 's' : ''}`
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
              <span className="ml-2 text-gray-600">Cargando clientes...</span>
            </div>
          ) : (
            <>
              {/* Customer List */}
              <CustomerList
                customers={currentCustomers}
                onView={handleViewCustomer}
                onEdit={handleEditCustomer}
                onDelete={handleDeleteCustomer}
                onHistory={handleHistoryCustomer}
                onCreateManychat={handleCreateManychat}
                manychatLoading={manychatLoading}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {customers.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserPlus className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay clientes registrados
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Comienza agregando tu primer cliente al sistema
                  </p>
                  <button
                    onClick={handleAddCustomer}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Agregar Primer Cliente</span>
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

      {/* Customer Order History Modal */}
      <CustomerOrderHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => {
          setIsHistoryModalOpen(false);
          setHistoryCustomer(null);
        }}
        customer={historyCustomer}
      />

      {/* Customer View Modal */}
      <CustomerViewModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewingCustomer(null);
        }}
        customer={viewingCustomer}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setCustomerToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        customer={customerToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Clientes;