import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Loader as Loader2, CircleAlert as AlertCircle, ShoppingCart } from 'lucide-react';
import { OrderWithDetails } from '../types/order';
import { orderService } from '../services/orderService';
import { weekService } from '../services/weekService';
import { deliveryTrackingService } from '../services/deliveryTrackingService';
import { supabase } from '../config/supabase';
import OrderList from '../components/orders/OrderList';
import OrderDetailsModal from '../components/orders/OrderDetailsModal';
import OrderEditModal from '../components/orders/OrderEditModal';
import InvoiceModal from '../components/orders/InvoiceModal';
import DeleteConfirmDialog from '../components/orders/DeleteConfirmDialog';
import Pagination from '../components/ingredientCategories/Pagination';
import SearchFilter from '../components/ingredientCategories/SearchFilter';
import PermissionGate from '../components/common/PermissionGate';

type SortField = 'order_id' | 'order_customer_name' | 'order_total_price' | 'order_status' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const Pedidos: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [allWeeks, setAllWeeks] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<OrderWithDetails | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [selectedWeekFilter, setSelectedWeekFilter] = useState<string>('');
  const [selectedDeliveryDateFilter, setSelectedDeliveryDateFilter] = useState<string>('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load orders with server-side pagination when parameters change
  useEffect(() => {
    loadOrders();
  }, [currentPage, itemsPerPage, sortField, sortDirection, debouncedSearchTerm, selectedWeekFilter, selectedDeliveryDateFilter]);

  // Load weeks on component mount
  useEffect(() => {
    loadWeeks();
  }, []);

  // Helper function to format dates
  const formatDate = (dateString: string): string => {
    // Parse date string directly to avoid timezone conversion
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await orderService.getOrders({
        page: currentPage,
        limit: itemsPerPage,
        sortBy: sortField || 'created_at',
        sortDirection: sortDirection || 'desc',
        searchTerm: debouncedSearchTerm,
        weekFilter: selectedWeekFilter,
        deliveryDateFilter: selectedDeliveryDateFilter
      });
      setOrders(result.orders);
      setTotalCount(result.totalCount);
    } catch (err) {
      setError('Error al cargar los pedidos');
      console.error('Error loading orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadWeeks = async () => {
    try {
      const data = await weekService.getWeeks();
      setAllWeeks(data);
    } catch (err) {
      console.error('Error loading weeks:', err);
    }
  };

  // Calculate pagination using server-side total count
  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const currentOrders = orders; // Orders are already paginated from server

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

  const handleWeekFilterChange = (weekName: string) => {
    setSelectedWeekFilter(weekName);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleDeliveryDateFilterChange = (date: string) => {
    setSelectedDeliveryDateFilter(date);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setSelectedWeekFilter('');
    setSelectedDeliveryDateFilter('');
    setCurrentPage(1); // Reset to first page
  };

  // Get unique delivery dates from current page of orders for filter dropdown
  const getUniqueDeliveryDates = (): string[] => {
    const allDates = orders.flatMap(order => order.delivery_dates || []);
    const uniqueDates = Array.from(new Set(allDates.filter(Boolean)));
    return uniqueDates.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  };

  const uniqueDeliveryDates = getUniqueDeliveryDates();

  const handleSort = (field: SortField, direction: SortDirection) => {
    setSortField(field);
    setSortDirection(direction);
    setCurrentPage(1); // Reset to first page when sorting
  };

  const handleNewOrder = () => {
    navigate('/pedidos/nuevo');
  };

  const handleViewOrder = (order: OrderWithDetails) => {
    setSelectedOrder(order);
    setIsDetailsModalOpen(true);
  };

  const handleEditOrder = (order: OrderWithDetails) => {
    navigate(`/pedidos/editar/${order.id}`);
  };

  const handleDeleteOrder = (order: OrderWithDetails) => {
    setOrderToDelete(order);
    setIsDeleteDialogOpen(true);
  };

  const handleInvoiceOrder = (order: OrderWithDetails) => {
    setSelectedOrder(order);
    setIsInvoiceModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;

    try {
      setOperationLoading(true);

      // Delete from Hola Entregas before deleting the order
      const { data: submissions } = await supabase
        .from('delivery_tracking_submissions')
        .select('delivery_order_id')
        .eq('order_id', orderToDelete.order_id)
        .eq('submission_status', 'success')
        .not('delivery_order_id', 'is', null);

      if (submissions && submissions.length > 0) {
        for (const sub of submissions) {
          if (sub.delivery_order_id) {
            await deliveryTrackingService.deleteOrderFromTracking(sub.delivery_order_id);
          }
        }
      }

      // Clean up any remaining submission records (failed/pending)
      await supabase
        .from('delivery_tracking_submissions')
        .delete()
        .eq('order_id', orderToDelete.order_id);

      await orderService.deleteOrder(orderToDelete.id);
      await loadOrders();
      setIsDeleteDialogOpen(false);
      setOrderToDelete(null);
    } catch (err) {
      console.error('Error deleting order:', err);
      setError('Error al eliminar el pedido');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleTogglePayment = async (order: OrderWithDetails, newStatus: 'pending' | 'completed') => {
    try {
      // Update order status (this will also sync invoice status and payment_date)
      await orderService.updateOrderStatus(order.id, newStatus);

      // Reload orders to get the updated payment_date and balance information
      await loadOrders();
    } catch (err) {
      console.error('Error updating payment status:', err);
      setError('Error al actualizar el estado de pago');
      throw err; // Re-throw to handle in OrderList component
    }
  };
  const handleSaveEdit = async () => {
    await loadOrders(); // Refresh the list after edit
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
            Gestión de Pedidos
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">
            Sistema completo para administrar y rastrear todos los pedidos
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8 space-y-4">
            {/* Top Row: Add Button */}
            <div className="flex justify-start">
              <PermissionGate permission="orders_create">
                <button
                  onClick={handleNewOrder}
                  className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
                >
                  <Plus className="w-5 h-5" />
                  <span>Nuevo Pedido</span>
                </button>
              </PermissionGate>
            </div>
            
            {/* Second Row: Search and Week Filter - Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="flex-1">
                <label htmlFor="search_orders" className="block text-sm font-medium text-gray-700 mb-2">
                  Buscar Pedidos
                </label>
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por cliente, ID, factura..."
                  loading={loading}
                />
              </div>
              
              <div className="flex-1">
                <div>
                  <label htmlFor="week_filter" className="block text-sm font-medium text-gray-700 mb-2">
                    Filtrar por Semana
                  </label>
                </div>
                <select
                  id="week_filter"
                  value={selectedWeekFilter}
                  onChange={(e) => handleWeekFilterChange(e.target.value)}
                  className="w-full px-3 lg:px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm lg:text-base"
                  disabled={loading}
                >
                  <option value="">Todas las semanas</option>
                  {allWeeks.map((week) => (
                    <option key={week.id} value={week.week_name}>
                      {week.week_name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex-1">
                <div>
                  <label htmlFor="delivery_date_filter" className="block text-sm font-medium text-gray-700 mb-2">
                    Filtrar por Fecha de Entrega
                  </label>
                </div>
                <select
                  id="delivery_date_filter"
                  value={selectedDeliveryDateFilter}
                  onChange={(e) => handleDeliveryDateFilterChange(e.target.value)}
                  className="w-full px-3 lg:px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm lg:text-base"
                  disabled={loading}
                >
                  <option value="">Todas las fechas</option>
                  {uniqueDeliveryDates.map((date) => (
                    <option key={date} value={date}>
                      {formatDate(date)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            {/* Clear Filters Button */}
            {(searchTerm || selectedWeekFilter || selectedDeliveryDateFilter) && (
              <div className="flex justify-start">
                <button
                  onClick={handleClearAllFilters}
                  className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                >
                  Limpiar Filtros
                </button>
              </div>
            )}
            
            {/* Results Summary */}
            {!loading && (
              <div className="text-xs lg:text-sm text-gray-600 px-1">
                {searchTerm || selectedWeekFilter || selectedDeliveryDateFilter ? (
                  <>
                    Mostrando {totalCount} resultado{totalCount !== 1 ? 's' : ''}
                    {(searchTerm || selectedWeekFilter || selectedDeliveryDateFilter) && (
                      <span className="ml-1">
                        {searchTerm && (
                          <>para "<span className="font-medium">{searchTerm}</span>"</>
                        )}
                        {searchTerm && (selectedWeekFilter || selectedDeliveryDateFilter) && ' y '}
                        {selectedWeekFilter && (
                          <>semana "<span className="font-medium">{selectedWeekFilter}</span>"</>
                        )}
                        {selectedWeekFilter && selectedDeliveryDateFilter && ' y '}
                        {selectedDeliveryDateFilter && (
                          <>fecha "<span className="font-medium">{formatDate(selectedDeliveryDateFilter)}</span>"</>
                        )}
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalCount} pedido${totalCount !== 1 ? 's' : ''}`
                )}
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-3 lg:px-4 py-3 rounded-xl flex items-center space-x-2 mx-1 lg:mx-0">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm lg:text-base">{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600 text-sm lg:text-base">Cargando pedidos...</span>
            </div>
          ) : (
            <>
              {/* Order List */}
              <OrderList
                orders={currentOrders}
                onView={handleViewOrder}
                onEdit={handleEditOrder}
                onDelete={handleDeleteOrder}
                onInvoice={handleInvoiceOrder}
                onTogglePayment={handleTogglePayment}
                onPaymentDateUpdate={loadOrders}
                loading={loading}
                disabled={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {orders.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <button
                    onClick={handleNewOrder}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Crear Primer Pedido</span>
                  </button>
                </div>
              )}

              {/* No Results with Filters State */}
              {!loading && orders.length === 0 && totalCount === 0 && (searchTerm || selectedWeekFilter || selectedDeliveryDateFilter) && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShoppingCart className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No se encontraron pedidos
                  </h3>
                  <p className="text-gray-600 mb-4">
                    No hay pedidos que coincidan con los filtros aplicados
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                      >
                        Limpiar búsqueda
                      </button>
                    )}
                    {selectedWeekFilter && (
                      <button
                        onClick={() => setSelectedWeekFilter('')}
                        className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                      >
                        Limpiar filtro de semana
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalCount}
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
          setOrderToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        order={orderToDelete}
        loading={operationLoading}
      />

      {/* Order Details Modal */}
      <OrderDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
      />

      {/* Order Edit Modal */}
      <OrderEditModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedOrder(null);
        }}
        onSave={handleSaveEdit}
        order={selectedOrder}
      />

      {/* Invoice Modal */}
      <InvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => {
          setIsInvoiceModalOpen(false);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
      />
    </div>
  );
};

export default Pedidos;