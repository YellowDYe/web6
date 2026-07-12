import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Loader2,
  AlertCircle,
  FileText,
  DollarSign
} from 'lucide-react';
import { Invoice } from '../../types/invoice';
import { invoiceService } from '../../services/invoiceService';
import { orderService } from '../../services/orderService';
import { incomeService } from '../../services/incomeService';
import { IncomeWithDetails } from '../../types/income';
import { supabase } from '../../config/supabase';
import InvoiceList from '../../components/invoices/InvoiceList';
import DeleteConfirmDialog from '../../components/invoices/DeleteConfirmDialog';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';

type SortField = 'invoice_number' | 'customer_name' | 'total_amount' | 'invoice_status' | 'invoice_date';
type SortDirection = 'asc' | 'desc' | null;

const Ingresos: React.FC = () => {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [sortedInvoices, setSortedInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [simpleIncomes, setSimpleIncomes] = useState<IncomeWithDetails[]>([]);
  const [incomesLoading, setIncomesLoading] = useState(true);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load invoices and incomes on component mount
  useEffect(() => {
    loadInvoices();
    loadSimpleIncomes();
  }, []);

  // Filter and sort invoices based on search term and sort criteria
  useEffect(() => {
    let filtered: Invoice[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = invoices;
    } else {
      filtered = invoices.filter(invoice =>
        invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customer_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.invoice_status.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.invoice_summary.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredInvoices(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortInvoices(sorted, sortField, sortDirection);
    }
    
    setSortedInvoices(sorted);
    // Only reset to first page when search term or sort criteria change, not when invoices data updates
  }, [invoices, searchTerm, sortField, sortDirection]);

  // Separate effect to handle page reset only for search and sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortInvoices = (
    invoicesToSort: Invoice[], 
    field: SortField, 
    direction: SortDirection
  ): Invoice[] => {
    if (!direction) return invoicesToSort;

    return [...invoicesToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'invoice_date':
          // Date comparison
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
          break;
        case 'total_amount':
          // Numeric comparison
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
          break;
        case 'invoice_number':
          // Numeric comparison for invoice numbers (extract number from YYYY-NNN)
          const aNum = parseInt(aValue.split('-')[1]) || 0;
          const bNum = parseInt(bValue.split('-')[1]) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'customer_name':
        case 'invoice_status':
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

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await invoiceService.getInvoices();
      setInvoices(data);
    } catch (err) {
      setError('Error al cargar los tickets de venta');
      console.error('Error loading invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadSimpleIncomes = async () => {
    try {
      setIncomesLoading(true);
      const data = await incomeService.getIncomes();
      setSimpleIncomes(data);
    } catch (err) {
      console.error('Error loading simple incomes:', err);
    } finally {
      setIncomesLoading(false);
    }
  };

  const getTotalSimpleIncome = () => {
    return simpleIncomes.reduce((sum, income) => sum + income.income_amount, 0);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  // Calculate pagination
  const totalItems = sortedInvoices.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentInvoices = sortedInvoices.slice(startIndex, endIndex);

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

  const handleCreateInvoice = () => {
    navigate('/contabilidad/ingresos/crear');
  };

  const handleEditInvoice = (invoice: Invoice) => {
    navigate(`/contabilidad/ingresos/editar/${invoice.id}`);
  };

  const handleDeleteInvoice = (invoice: Invoice) => {
    setInvoiceToDelete(invoice);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) return;

    try {
      setOperationLoading(true);
      await invoiceService.deleteInvoice(invoiceToDelete.id);
      await loadInvoices(); // Refresh the list
      setIsDeleteDialogOpen(false);
      setInvoiceToDelete(null);
    } catch (err) {
      console.error('Error deleting invoice:', err);
      setError('Error al eliminar el ticket de venta');
    }
  };

  const handleToggleStatus = async (invoice: Invoice, newStatus: 'draft' | 'sent' | 'paid' | 'cancelled') => {
    try {
      // Update invoice status
      await invoiceService.updateInvoiceStatus(invoice.id, newStatus);
      
      // Update corresponding order status
      try {
        const { data: order, error: orderError } = await supabase
          .from('orders')
          .select('id, order_status')
          .eq('order_id', invoice.order_id)
          .single();
        
        if (!orderError && order) {
          const newOrderStatus = newStatus === 'paid' ? 'completed' : 'pending';
          await orderService.updateOrder(order.id, { order_status: newOrderStatus });
        }
      } catch (orderError) {
        console.warn('Could not update corresponding order status:', orderError);
        // Don't fail the invoice update if order update fails
      }
      
      // Update the invoice in the current state without reloading
      setInvoices(prev => prev.map(inv => 
        inv.id === invoice.id 
          ? { ...inv, invoice_status: newStatus, updated_at: new Date().toISOString() }
          : inv
      ));
    } catch (err) {
      console.error('Error updating invoice status:', err);
      setError('Error al actualizar el estado del ticket');
      throw err; // Re-throw to handle in InvoiceList component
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
                  Gestión de Ingresos
                </h1>
                <p className="text-gray-600 mt-1">
                  Administra tickets de venta e ingresos simples
                </p>
              </div>
            </div>
          </div>

          {/* Simple Incomes Summary Card */}
          {!incomesLoading && simpleIncomes.length > 0 && (
            <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-4 mt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-500 p-2 rounded-lg">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-green-800">
                      Ingresos Simples Registrados
                    </h4>
                    <p className="text-2xl font-bold text-green-900 font-poppins">
                      {formatCurrency(getTotalSimpleIncome())}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-700 mb-1">
                    {simpleIncomes.length} ingreso{simpleIncomes.length !== 1 ? 's' : ''}
                  </p>
                  <button
                    onClick={() => navigate('/contabilidad/ingresos/ingresos-simples')}
                    className="text-xs text-green-700 hover:text-green-900 font-medium underline"
                  >
                    Ver detalles
                  </button>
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
            {/* Top Row: Add Button and Search */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                <button
                  onClick={handleCreateInvoice}
                  className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
                >
                  <Plus className="w-5 h-5" />
                  <span>Crear Ticket de Venta</span>
                </button>
                <button
                  onClick={() => navigate('/contabilidad/ingresos/ingresos-simples')}
                  className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
                >
                  <DollarSign className="w-5 h-5" />
                  <span>Ingresos Simples</span>
                </button>
              </div>

              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por número, cliente, email..."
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
                    {totalItems !== invoices.length && ` de ${invoices.length} tickets`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} ticket${totalItems !== 1 ? 's' : ''} de venta`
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
              <span className="ml-2 text-gray-600">Cargando tickets de venta...</span>
            </div>
          ) : (
            <>
              {/* Invoice List */}
              <InvoiceList
                invoices={currentInvoices}
                onEdit={handleEditInvoice}
                onDelete={handleDeleteInvoice}
                onToggleStatus={handleToggleStatus}
                onPaymentDateUpdate={loadInvoices}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {invoices.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay tickets de venta registrados
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Comienza creando tu primer ticket de venta
                  </p>
                  <button
                    onClick={handleCreateInvoice}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Crear Primer Ticket</span>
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
          setInvoiceToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        invoice={invoiceToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Ingresos;