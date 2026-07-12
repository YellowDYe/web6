import React, { useState } from 'react';
import { Edit, Trash2, FileText, Calendar, ChevronUp, ChevronDown, ChevronsUpDown, User, Mail, DollarSign, Check, X, Pencil } from 'lucide-react';
import { Invoice } from '../../types/invoice';
import { useAuth } from '../../hooks/useAuth';

type SortField = 'invoice_number' | 'customer_name' | 'total_amount' | 'invoice_status' | 'invoice_date';
type SortDirection = 'asc' | 'desc' | null;

interface InvoiceListProps {
  invoices: Invoice[];
  onEdit: (invoice: Invoice) => void;
  onDelete: (invoice: Invoice) => void;
  loading?: boolean;
  onSort?: (field: SortField, direction: SortDirection) => void;
  onToggleStatus?: (invoice: Invoice, newStatus: 'draft' | 'sent' | 'paid' | 'cancelled') => Promise<void>;
  onPaymentDateUpdate?: () => Promise<void>;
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

const InvoiceList: React.FC<InvoiceListProps> = ({
  invoices,
  onEdit,
  onDelete,
  loading = false,
  onToggleStatus,
  onPaymentDateUpdate,
  onSort,
  sortField,
  sortDirection
}) => {
  const [updatingInvoices, setUpdatingInvoices] = useState<Set<string>>(new Set());
  const [editingPaymentDate, setEditingPaymentDate] = useState<string | null>(null);
  const [tempPaymentDate, setTempPaymentDate] = useState<string>('');
  const [savingPaymentDate, setSavingPaymentDate] = useState(false);
  const { hasPermission } = useAuth();

  const handleStatusToggle = async (invoice: Invoice) => {
    if (!onToggleStatus || invoice.invoice_status === 'cancelled') return;
    
    const newStatus = invoice.invoice_status === 'paid' ? 'draft' : 'paid';
    
    try {
      setUpdatingInvoices(prev => new Set(prev).add(invoice.id));
      // Use invoiceService.updateInvoiceStatus to trigger bank account adjustments
      const { invoiceService } = await import('../../services/invoiceService');
      await invoiceService.updateInvoiceStatus(invoice.id, newStatus);
      
      // Call the parent callback to refresh the list
      if (onToggleStatus) {
        await onToggleStatus(invoice, newStatus);
      }
    } catch (error) {
      console.error('Error updating invoice status:', error);
    } finally {
      setUpdatingInvoices(prev => {
        const newSet = new Set(prev);
        newSet.delete(invoice.id);
        return newSet;
      });
    }
  };

  const isInvoiceUpdating = (invoiceId: string) => updatingInvoices.has(invoiceId);

  const handleEditPaymentDate = (invoice: Invoice) => {
    setEditingPaymentDate(invoice.id);
    setTempPaymentDate(invoice.payment_date || '');
  };

  const handleCancelEditPaymentDate = () => {
    setEditingPaymentDate(null);
    setTempPaymentDate('');
  };

  const handleSavePaymentDate = async (invoice: Invoice) => {
    if (!tempPaymentDate) {
      handleCancelEditPaymentDate();
      return;
    }

    try {
      setSavingPaymentDate(true);
      const { invoiceService } = await import('../../services/invoiceService');

      await invoiceService.updateInvoice(invoice.id, {
        payment_date: tempPaymentDate
      });

      handleCancelEditPaymentDate();

      if (onPaymentDateUpdate) {
        await onPaymentDateUpdate();
      }
    } catch (error) {
      console.error('Error updating payment date:', error);
      alert('Error al actualizar la fecha de pago');
    } finally {
      setSavingPaymentDate(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'paid':
        return 'bg-success-100 text-success-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft':
        return 'Borrador';
      case 'sent':
        return 'Enviado';
      case 'paid':
        return 'Pagado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const isToggleDisabled = (invoice: Invoice) => loading || isInvoiceUpdating(invoice.id) || invoice.invoice_status === 'cancelled';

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

  if (invoices.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <FileText className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron tickets de venta
        </h3>
        <p className="text-gray-600">
          No hay tickets que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-14 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="invoice_number"
                  label="Número"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Número'
              )}
            </div>
            <div className="col-span-3">
              {showSortableHeaders ? (
                <SortableHeader
                  field="customer_name"
                  label="Cliente"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Cliente'
              )}
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="invoice_date"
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
              <span>Fecha Pago</span>
            </div>
            <div className="col-span-2">
              {showSortableHeaders ? (
                <SortableHeader
                  field="total_amount"
                  label="Total"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Total'
              )}
            </div>
            <div className="col-span-1">
              {showSortableHeaders ? (
                <SortableHeader
                  field="invoice_status"
                  label="Estado"
                  currentSortField={sortField}
                  currentSortDirection={sortDirection}
                  onSort={handleSort}
                />
              ) : (
                'Estado'
              )}
            </div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Invoice List */}
      <div className="divide-y divide-gray-100">
        {invoices.map((invoice) => (
          <div
            key={invoice.id}
            className="p-6 hover:bg-gray-50 transition-colors duration-200"
          >
            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                    <FileText className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {invoice.invoice_number}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onEdit(invoice)}
                    className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Editar ticket"
                    aria-label={`Editar ticket ${invoice.invoice_number}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(invoice)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Eliminar ticket"
                    aria-label={`Eliminar ticket ${invoice.invoice_number}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-3 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                  {invoice.customer_name}
                </h3>

                {/* Invoice Info */}
                <div className="space-y-1 mb-3">
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Mail className="w-3 h-3 mr-2" />
                    <span className="truncate">{invoice.customer_email}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600 min-w-0">
                    <Calendar className="w-3 h-3 mr-2" />
                    <span className="truncate">{formatDate(invoice.invoice_date)}</span>
                  </div>
                  <div className="mb-1">
                    {editingPaymentDate === invoice.id ? (
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                        <input
                          type="date"
                          value={tempPaymentDate}
                          onChange={(e) => setTempPaymentDate(e.target.value)}
                          className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          disabled={savingPaymentDate}
                        />
                        <button
                          onClick={() => handleSavePaymentDate(invoice)}
                          disabled={savingPaymentDate}
                          className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                          title="Guardar"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={handleCancelEditPaymentDate}
                          disabled={savingPaymentDate}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                          title="Cancelar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => hasPermission('orders_edit') && handleEditPaymentDate(invoice)}
                        className={`flex items-center text-sm ${hasPermission('orders_edit') ? 'cursor-pointer hover:bg-gray-50' : ''} rounded p-1 -ml-1 transition-colors`}
                      >
                        <Calendar className="w-3 h-3 mr-1 flex-shrink-0 text-gray-400" />
                        <span className={invoice.payment_date ? 'text-success-600 font-medium' : 'text-gray-400 italic'}>
                          Pago: {invoice.payment_date ? formatDate(invoice.payment_date) : 'Sin fecha'}
                        </span>
                        {hasPermission('orders_edit') && (
                          <Pencil className="w-3 h-3 ml-1 text-gray-400" />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center text-sm text-gray-900 font-semibold min-w-0">
                    <DollarSign className="w-3 h-3 mr-2" />
                    <span className="truncate">{formatCurrency(invoice.total_amount)}</span>
                  </div>
                </div>

                {/* Status */}
                <div className="mb-2 flex items-center justify-start">
                  <button
                    onClick={() => handleStatusToggle(invoice)}
                    disabled={isToggleDisabled(invoice)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                      invoice.invoice_status === 'paid' ? 'bg-success-600' : 'bg-gray-300'
                    } ${isToggleDisabled(invoice) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title={invoice.invoice_status === 'paid' ? 'Marcar como borrador' : 'Marcar como pagado'}
                  >
                    {isInvoiceUpdating(invoice.id) ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          invoice.invoice_status === 'paid' ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-14 gap-4 items-center">
                {/* Number Column */}
                <div className="col-span-2 min-w-0">
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                    {invoice.invoice_number}
                  </span>
                </div>

                {/* Customer Column */}
                <div className="col-span-3 min-w-0">
                  <div className="flex items-center space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <FileText className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {invoice.customer_name}
                      </h3>
                      <p className="text-sm text-gray-600 truncate">
                        {invoice.customer_email}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Date Column */}
                <div className="col-span-2 min-w-0">
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-1 flex-shrink-0" />
                    <span className="truncate">{formatDate(invoice.invoice_date)}</span>
                  </div>
                </div>

                {/* Payment Date Column */}
                <div className="col-span-2 min-w-0">
                  {editingPaymentDate === invoice.id ? (
                    <div className="flex items-center space-x-1">
                      <input
                        type="date"
                        value={tempPaymentDate}
                        onChange={(e) => setTempPaymentDate(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        disabled={savingPaymentDate}
                      />
                      <button
                        onClick={() => handleSavePaymentDate(invoice)}
                        disabled={savingPaymentDate}
                        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
                        title="Guardar"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleCancelEditPaymentDate}
                        disabled={savingPaymentDate}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => hasPermission('orders_edit') && handleEditPaymentDate(invoice)}
                      className={`flex items-center text-sm ${hasPermission('orders_edit') ? 'cursor-pointer hover:bg-gray-50' : ''} rounded p-1 transition-colors group`}
                    >
                      <Calendar className="w-4 h-4 mr-1 flex-shrink-0 text-gray-400" />
                      <span className={invoice.payment_date ? 'text-success-600 font-medium' : 'text-gray-400 italic'}>
                        {invoice.payment_date ? formatDate(invoice.payment_date) : 'Sin fecha'}
                      </span>
                      {hasPermission('orders_edit') && (
                        <Pencil className="w-3 h-3 ml-1 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  )}
                </div>

                {/* Total Column */}
                <div className="col-span-2 min-w-0">
                  <p className="text-lg font-semibold text-gray-900 truncate">
                    {formatCurrency(invoice.total_amount)}
                  </p>
                </div>

                {/* Status Column */}
                <div className="col-span-1 min-w-0 flex items-center justify-center">
                  <button
                    onClick={() => handleStatusToggle(invoice)}
                    disabled={isToggleDisabled(invoice)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                      invoice.invoice_status === 'paid' ? 'bg-success-600' : 'bg-gray-300'
                    } ${isToggleDisabled(invoice) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title={invoice.invoice_status === 'paid' ? 'Marcar como borrador' : 'Marcar como pagado'}
                  >
                    {isInvoiceUpdating(invoice.id) ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          invoice.invoice_status === 'paid' ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    )}
                  </button>
                </div>

                {/* Actions Column */}
                <div className="col-span-2">
                  <div className="flex justify-end space-x-1 xl:space-x-2">
                    <button
                      onClick={() => onEdit(invoice)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Editar ticket"
                      aria-label={`Editar ticket ${invoice.invoice_number}`}
                    >
                      <Edit className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(invoice)}
                      className="p-1.5 xl:p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar ticket"
                      aria-label={`Eliminar ticket ${invoice.invoice_number}`}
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

export default InvoiceList;