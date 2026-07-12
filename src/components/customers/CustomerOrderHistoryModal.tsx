import React, { useState, useEffect, useCallback } from 'react';
import {
  X, History, FileText, Loader2, AlertCircle, CheckCircle,
  Calendar, DollarSign, Package, ChevronDown, ChevronUp
} from 'lucide-react';
import { CustomerWithDetails } from '../../types/customer';
import { Invoice } from '../../types/invoice';
import { supabase } from '../../config/supabase';
import { orderService } from '../../services/orderService';
import { invoiceService } from '../../services/invoiceService';
import { BILLABLE_MEAL_TYPES } from '../../types/orderMenu';
import MultiOrderCFDIModal from './MultiOrderCFDIModal';

interface CustomerOrderRecord {
  order_id: string;
  order_db_id: string;
  order_date: string;
  order_status: string;
  order_total_price: number;
  week_names: string[];
  invoice: Invoice | null;
  cfdi_status: 'none' | 'active' | 'cancelled';
}

interface CustomerOrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerWithDetails | null;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  processing: 'En proceso',
  completed: 'Completado',
  cancelled: 'Cancelado',
  delivered: 'Entregado',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  delivered: 'bg-emerald-100 text-emerald-800',
};

const CustomerOrderHistoryModal: React.FC<CustomerOrderHistoryModalProps> = ({
  isOpen,
  onClose,
  customer,
}) => {
  const [records, setRecords] = useState<CustomerOrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCFDIModal, setShowCFDIModal] = useState(false);
  const [cfdiWasGenerated, setCfdiWasGenerated] = useState(false);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const loadHistory = useCallback(async () => {
    if (!customer) return;
    setLoading(true);
    setError(null);
    setSelectedIds(new Set());

    try {
      const { data: orders, error: ordersErr } = await supabase
        .from('orders')
        .select(`
          id,
          order_id,
          order_date,
          order_status,
          order_total_price,
          created_at
        `)
        .eq('customer_id', customer.customer_id)
        .order('created_at', { ascending: false });

      if (ordersErr) throw ordersErr;
      if (!orders || orders.length === 0) {
        setRecords([]);
        return;
      }

      const orderIds = orders.map(o => o.order_id);

      const { data: allWeeks } = await supabase
        .from('order_weeks')
        .select('order_id, weeks(week_name)')
        .in('order_id', orderIds);

      const weeksByOrder: Record<string, string[]> = {};
      (allWeeks || []).forEach((w: any) => {
        if (!weeksByOrder[w.order_id]) weeksByOrder[w.order_id] = [];
        if (w.weeks?.week_name) weeksByOrder[w.order_id].push(w.weeks.week_name);
      });

      const { data: allInvoices } = await supabase
        .from('invoices')
        .select('*')
        .in('order_id', orderIds);

      const invoiceByOrder: Record<string, Invoice> = {};
      (allInvoices || []).forEach((inv: any) => {
        invoiceByOrder[inv.order_id] = inv as Invoice;
      });

      const recs: CustomerOrderRecord[] = orders.map(order => {
        const inv = invoiceByOrder[order.order_id] || null;
        let cfdi_status: CustomerOrderRecord['cfdi_status'] = 'none';
        if (inv?.facturama_cfdi_id) {
          cfdi_status = inv.facturama_cfdi_status === 'cancelled' ? 'cancelled' : 'active';
        }
        return {
          order_id: order.order_id,
          order_db_id: order.id,
          order_date: order.order_date || order.created_at,
          order_status: order.order_status,
          order_total_price: order.order_total_price,
          week_names: weeksByOrder[order.order_id] || [],
          invoice: inv,
          cfdi_status,
        };
      });

      setRecords(recs);
    } catch (err: any) {
      console.error('Error loading customer order history:', err);
      setError('Error al cargar el historial de pedidos');
    } finally {
      setLoading(false);
    }
  }, [customer]);

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen, loadHistory]);

  const sortedRecords = [...records].sort((a, b) => {
    const aDate = new Date(a.order_date).getTime();
    const bDate = new Date(b.order_date).getTime();
    return sortDir === 'desc' ? bDate - aDate : aDate - bDate;
  });

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const isSelectable = (rec: CustomerOrderRecord) =>
    !!rec.invoice && rec.cfdi_status !== 'active';

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const selectable = sortedRecords.filter(isSelectable).map(r => r.order_id);
    if (selectable.every(id => selectedIds.has(id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectable));
    }
  };

  const selectedRecords = sortedRecords.filter(r => selectedIds.has(r.order_id));
  const selectedInvoices = selectedRecords.map(r => r.invoice!).filter(Boolean);

  const selectableCount = sortedRecords.filter(isSelectable).length;
  const allSelectableSelected = selectableCount > 0 && sortedRecords.filter(isSelectable).every(r => selectedIds.has(r.order_id));

  const handleCfdiSuccess = () => {
    setCfdiWasGenerated(true);
  };

  const handleCfdiModalClose = () => {
    setShowCFDIModal(false);
    if (cfdiWasGenerated) {
      setCfdiWasGenerated(false);
      loadHistory();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
            <div className="flex items-center space-x-3">
              <div className="bg-emerald-100 p-2 rounded-lg">
                <History className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 font-poppins">Historial de Pedidos</h2>
                {customer && (
                  <p className="text-sm text-gray-500">
                    {customer.customer_name} {customer.customer_lastname} — {customer.customer_id}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Actions bar */}
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center space-x-3 text-sm text-gray-600">
              {selectedIds.size > 0 ? (
                <span className="font-medium text-emerald-700">
                  {selectedIds.size} pedido{selectedIds.size !== 1 ? 's' : ''} seleccionado{selectedIds.size !== 1 ? 's' : ''}
                </span>
              ) : (
                <span>{records.length} pedido{records.length !== 1 ? 's' : ''} en total</span>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}
                className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                <span>Fecha</span>
                {sortDir === 'desc' ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  if (selectedIds.size > 0) {
                    setShowCFDIModal(true);
                  }
                }}
                disabled={selectedIds.size === 0}
                className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>Crear CFDI ({selectedIds.size})</span>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                <span className="ml-3 text-gray-600">Cargando historial...</span>
              </div>
            ) : error ? (
              <div className="m-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            ) : records.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Sin pedidos</h3>
                <p className="text-gray-500 text-sm">Este cliente no tiene pedidos registrados.</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={allSelectableSelected}
                        onChange={toggleSelectAll}
                        disabled={selectableCount === 0}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        title="Seleccionar todos los pedidos facturables"
                      />
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Pedido</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Fecha</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Estado</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Semanas</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Total</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Ticket</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">CFDI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedRecords.map(rec => {
                    const selectable = isSelectable(rec);
                    const selected = selectedIds.has(rec.order_id);
                    return (
                      <tr
                        key={rec.order_id}
                        className={`transition-colors ${selected ? 'bg-emerald-50' : 'hover:bg-gray-50'} ${!selectable ? 'opacity-60' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelect(rec.order_id)}
                            disabled={!selectable}
                            className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded">
                            {rec.order_id}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {formatDate(rec.order_date)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[rec.order_status] || 'bg-gray-100 text-gray-800'}`}>
                            {STATUS_LABELS[rec.order_status] || rec.order_status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {rec.week_names.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {rec.week_names.map((wn, i) => (
                                <span key={i} className="text-xs text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                                  {wn}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900">
                          {formatCurrency(rec.order_total_price)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {rec.invoice ? (
                            <span className="inline-flex items-center space-x-1 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              <span>{rec.invoice.invoice_number}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">Sin ticket</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {rec.cfdi_status === 'active' ? (
                            <span className="inline-flex items-center space-x-1 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              <span>Timbrado</span>
                            </span>
                          ) : rec.cfdi_status === 'cancelled' ? (
                            <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">Cancelado</span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 flex-shrink-0 flex items-center justify-between bg-gray-50">
            <p className="text-xs text-gray-500">
              Solo se pueden seleccionar pedidos con ticket y sin CFDI activo.
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {showCFDIModal && customer && (
        <MultiOrderCFDIModal
          isOpen={showCFDIModal}
          onClose={handleCfdiModalClose}
          customer={customer}
          invoices={selectedInvoices}
          orderRecords={selectedRecords}
          onSuccess={handleCfdiSuccess}
        />
      )}
    </>
  );
};

export default CustomerOrderHistoryModal;
