import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Calendar, ListFilter as Filter, SquareCheck as CheckSquare, Square, Loader as Loader2, CircleAlert as AlertCircle, CircleCheck as CheckCircle, CreditCard, Send, ChevronDown, X, Eye, Receipt } from 'lucide-react';
import { supabase } from '../../config/supabase';
import { Invoice } from '../../types/invoice';
import { BankAccount } from '../../types/bankAccount';
import { bankAccountService } from '../../services/bankAccountService';
import { facturamaService } from '../../services/facturamaService';
import { facturamaConfigService } from '../../services/facturamaConfigService';

const SAT_PAYMENT_FORMS = [
  { code: '01', label: '01 - Efectivo' },
  { code: '02', label: '02 - Cheque nominativo' },
  { code: '03', label: '03 - Transferencia electrónica de fondos' },
  { code: '04', label: '04 - Tarjeta de crédito' },
  { code: '05', label: '05 - Monedero electrónico' },
  { code: '06', label: '06 - Dinero electrónico' },
  { code: '08', label: '08 - Vales de despensa' },
  { code: '12', label: '12 - Dación en pago' },
  { code: '13', label: '13 - Pago por subrogación' },
  { code: '14', label: '14 - Pago por consignación' },
  { code: '15', label: '15 - Condonación' },
  { code: '17', label: '17 - Compensación' },
  { code: '23', label: '23 - Novación' },
  { code: '24', label: '24 - Confusión' },
  { code: '25', label: '25 - Remisión de deuda' },
  { code: '26', label: '26 - Prescripción o caducidad' },
  { code: '27', label: '27 - A satisfacción del acreedor' },
  { code: '28', label: '28 - Tarjeta de débito' },
  { code: '29', label: '29 - Tarjeta de servicios' },
  { code: '30', label: '30 - Aplicación de anticipos' },
  { code: '31', label: '31 - Intermediario pagos' },
  { code: '99', label: '99 - Por definir' },
];

const CfdiGlobal: React.FC = () => {
  const navigate = useNavigate();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [filterCfdi, setFilterCfdi] = useState<'without' | 'with' | 'all'>('without');
  const [filterBankAccount, setFilterBankAccount] = useState<string>('all');
  const [paymentForm, setPaymentForm] = useState('03');

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [configReady, setConfigReady] = useState<boolean | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  useEffect(() => {
    loadBankAccounts();
    checkConfig();
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [selectedMonth, selectedYear]);

  const checkConfig = async () => {
    try {
      const ready = await facturamaConfigService.isConfigured();
      setConfigReady(ready);
    } catch {
      setConfigReady(false);
    }
  };

  const loadBankAccounts = async () => {
    try {
      const accounts = await bankAccountService.getAccounts();
      setBankAccounts(accounts);
    } catch (err) {
      console.error('Error loading bank accounts:', err);
    }
  };

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      setSelectedIds(new Set());

      const startDate = new Date(selectedYear, selectedMonth - 1, 1);
      const endDate = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);

      const { data, error: queryError } = await supabase
        .from('invoices')
        .select('*')
        .eq('invoice_status', 'paid')
        .gte('payment_date', startDate.toISOString())
        .lte('payment_date', endDate.toISOString())
        .order('payment_date', { ascending: true });

      if (queryError) throw queryError;
      setInvoices(data || []);
    } catch (err: any) {
      setError(err.message || 'Error al cargar las facturas');
    } finally {
      setLoading(false);
    }
  };

  const filteredInvoices = useMemo(() => {
    let result = invoices;

    if (filterCfdi === 'without') {
      result = result.filter(inv => !inv.facturama_cfdi_status);
    } else if (filterCfdi === 'with') {
      result = result.filter(inv => !!inv.facturama_cfdi_status);
    }

    if (filterBankAccount !== 'all') {
      result = result.filter(inv => inv.bank_account_id === filterBankAccount);
    }

    return result;
  }, [invoices, filterCfdi, filterBankAccount]);

  const selectedInvoices = useMemo(() => {
    return filteredInvoices.filter(inv => selectedIds.has(inv.id));
  }, [filteredInvoices, selectedIds]);

  const totalSelected = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
  }, [selectedInvoices]);

  const taxSelected = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + Number(inv.tax_amount || 0) + Number(inv.delivery_tax_amount || 0), 0);
  }, [selectedInvoices]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredInvoices.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredInvoices.map(inv => inv.id)));
    }
  };

  const handleGenerate = async () => {
    if (selectedInvoices.length === 0) return;

    setShowPreviewModal(false);
    setGenerating(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await facturamaService.createGlobalCfdi(
        selectedInvoices,
        String(selectedMonth),
        String(selectedYear),
        paymentForm
      );

      const uuid = response.Complement?.TaxStamp?.Uuid || response.Id;
      setSuccess(`CFDI Global generado exitosamente. UUID: ${uuid}`);
      setSelectedIds(new Set());
      loadInvoices();
    } catch (err: any) {
      setError(err.message || 'Error al generar el CFDI Global');
    } finally {
      setGenerating(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getMonthOptions = () => {
    const months = [];
    for (let i = 0; i < 12; i++) {
      const date = new Date(selectedYear, i, 1);
      months.push({
        value: i + 1,
        label: date.toLocaleDateString('es-MX', { month: 'long' }),
      });
    }
    return months;
  };

  const getYearOptions = () => {
    const currentYear = new Date().getFullYear();
    return [currentYear - 1, currentYear, currentYear + 1];
  };

  const getCfdiStatusBadge = (invoice: Invoice) => {
    if (!invoice.facturama_cfdi_status) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
          Sin CFDI
        </span>
      );
    }
    if (invoice.facturama_cfdi_status === 'global') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
          Global
        </span>
      );
    }
    if (invoice.facturama_cfdi_status === 'active') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
          Individual
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">
        {invoice.facturama_cfdi_status}
      </span>
    );
  };

  const subtotalSelected = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + Number(inv.subtotal || 0), 0);
  }, [selectedInvoices]);

  const deliverySelected = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + Number(inv.delivery_option_price || 0), 0);
  }, [selectedInvoices]);

  const discountSelected = useMemo(() => {
    return selectedInvoices.reduce((sum, inv) => sum + Number(inv.plan_discount_amount || 0) + Number(inv.custom_discount_amount || 0), 0);
  }, [selectedInvoices]);

  const getPaymentFormLabel = () => {
    return SAT_PAYMENT_FORMS.find(pf => pf.code === paymentForm)?.label || paymentForm;
  };

  const getMonthName = () => {
    const date = new Date(selectedYear, selectedMonth - 1, 1);
    return date.toLocaleDateString('es-MX', { month: 'long' });
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPreviewModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50">
              <div className="flex items-center space-x-3">
                <div className="bg-amber-100 p-2 rounded-lg">
                  <Receipt className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Confirmar CFDI Global</h3>
                  <p className="text-sm text-gray-600">Revisa los datos antes de generar</p>
                </div>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
              {/* CFDI Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">Ingreso (I)</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Metodo de Pago</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">PUE</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Forma de Pago</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{getPaymentFormLabel()}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Periodo</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5 capitalize">{getMonthName()} {selectedYear}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Moneda</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">MXN</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Periodicidad</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">04 - Mensual</p>
                </div>
              </div>

              {/* Receiver Info */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Receptor</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">RFC:</span>
                    <span className="ml-2 font-medium text-gray-900">XAXX010101000</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Nombre:</span>
                    <span className="ml-2 font-medium text-gray-900">PUBLICO EN GENERAL</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Uso CFDI:</span>
                    <span className="ml-2 font-medium text-gray-900">S01 - Sin obligaciones fiscales</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Regimen:</span>
                    <span className="ml-2 font-medium text-gray-900">616 - Sin obligaciones fiscales</span>
                  </div>
                </div>
              </div>

              {/* Selected Invoices Table */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Facturas incluidas ({selectedInvoices.length})
                </h4>
                <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Ticket</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Cliente</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Fecha Pago</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selectedInvoices.map(inv => (
                        <tr key={inv.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium text-gray-900">{inv.invoice_number}</td>
                          <td className="px-3 py-2 text-gray-700">{inv.customer_name}</td>
                          <td className="px-3 py-2 text-gray-600">{formatDate(inv.payment_date)}</td>
                          <td className="px-3 py-2 text-right font-medium text-gray-900">{formatCurrency(Number(inv.total_amount))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-amber-800 mb-3">Resumen de Totales</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Subtotal (alimentos)</span>
                    <span className="font-medium text-gray-900">{formatCurrency(subtotalSelected)}</span>
                  </div>
                  {deliverySelected > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Envio</span>
                      <span className="font-medium text-gray-900">{formatCurrency(deliverySelected)}</span>
                    </div>
                  )}
                  {discountSelected > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Descuentos</span>
                      <span className="font-medium text-red-600">-{formatCurrency(discountSelected)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">IVA 16%</span>
                    <span className="font-medium text-gray-900">{formatCurrency(taxSelected)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-amber-300">
                    <span className="font-bold text-gray-900">Total CFDI</span>
                    <span className="font-bold text-gray-900 text-base">{formatCurrency(totalSelected)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="inline-flex items-center px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-sm transition-all duration-200 text-sm"
              >
                <Send className="w-4 h-4 mr-2" />
                Confirmar y Generar CFDI
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/contabilidad')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-amber-100 p-3 rounded-xl">
              <FileText className="w-7 h-7 text-amber-600" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                CFDI Global
              </h1>
              <p className="text-gray-600 mt-1">
                Genera una Factura Global (Público en General) para facturas pagadas sin CFDI individual
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* Config Warning */}
        {configReady === false && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-amber-800">Facturama no está configurado</p>
              <p className="text-sm text-amber-700 mt-1">
                Para generar CFDIs debes configurar las credenciales de Facturama en la sección de Administración.
              </p>
            </div>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4 flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-green-800">{success}</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Filters Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center space-x-2 mb-5">
            <Filter className="w-5 h-5 text-gray-500" />
            <h2 className="text-lg font-semibold text-gray-900">Filtros</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Month Selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mes</label>
              <div className="relative">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 capitalize"
                >
                  {getMonthOptions().map(m => (
                    <option key={m.value} value={m.value} className="capitalize">
                      {m.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Year Selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Año</label>
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  {getYearOptions().map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* CFDI Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Estado CFDI</label>
              <div className="relative">
                <select
                  value={filterCfdi}
                  onChange={(e) => setFilterCfdi(e.target.value as 'without' | 'with' | 'all')}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  <option value="without">Sin CFDI</option>
                  <option value="with">Con CFDI</option>
                  <option value="all">Todas</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Bank Account Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Cuenta Bancaria</label>
              <div className="relative">
                <select
                  value={filterBankAccount}
                  onChange={(e) => setFilterBankAccount(e.target.value)}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  <option value="all">Todas las cuentas</option>
                  {bankAccounts.map(acc => (
                    <option key={acc.account_id} value={acc.account_id}>
                      {acc.account_name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Payment Form */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Forma de Pago</label>
              <div className="relative">
                <select
                  value={paymentForm}
                  onChange={(e) => setPaymentForm(e.target.value)}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  {SAT_PAYMENT_FORMS.map(pf => (
                    <option key={pf.code} value={pf.code}>{pf.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Summary & Action Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-6">
            <div className="text-sm text-gray-600">
              <span className="font-semibold text-gray-900">{filteredInvoices.length}</span> facturas encontradas
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-semibold text-amber-700">{selectedInvoices.length}</span> seleccionadas
            </div>
            <div className="text-sm text-gray-600">
              IVA: <span className="font-semibold text-gray-900">{formatCurrency(taxSelected)}</span>
            </div>
            <div className="text-sm text-gray-600">
              Total: <span className="font-semibold text-gray-900">{formatCurrency(totalSelected)}</span>
            </div>
          </div>

          <button
            onClick={() => setShowPreviewModal(true)}
            disabled={generating || selectedInvoices.length === 0 || configReady === false}
            className="inline-flex items-center px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-xl shadow-sm transition-all duration-200 text-sm"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generando...
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 mr-2" />
                Previsualizar CFDI ({selectedInvoices.length})
              </>
            )}
          </button>
        </div>

        {/* Invoice Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
              <span className="ml-3 text-gray-600">Cargando facturas pagadas...</span>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gray-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-7 h-7 text-gray-400" />
              </div>
              <p className="text-gray-600 font-medium">No hay facturas pagadas para este período</p>
              <p className="text-sm text-gray-500 mt-1">
                Intenta seleccionar otro mes o ajustar los filtros
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left">
                      <button
                        onClick={toggleSelectAll}
                        className="flex items-center text-gray-500 hover:text-amber-600 transition-colors"
                      >
                        {selectedIds.size === filteredInvoices.length && filteredInvoices.length > 0 ? (
                          <CheckSquare className="w-5 h-5 text-amber-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Ticket
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Fecha Pago
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Cuenta
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      CFDI
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredInvoices.map((invoice) => {
                    const isSelected = selectedIds.has(invoice.id);
                    const hasCfdi = !!invoice.facturama_cfdi_status;

                    return (
                      <tr
                        key={invoice.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-amber-50' : 'hover:bg-gray-50'
                        } ${hasCfdi ? 'opacity-60' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleSelect(invoice.id)}
                            className="text-gray-500 hover:text-amber-600 transition-colors"
                            disabled={hasCfdi}
                          >
                            {isSelected ? (
                              <CheckSquare className="w-5 h-5 text-amber-600" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium text-gray-900">
                            {invoice.invoice_number}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-sm text-gray-700">
                              {formatDate(invoice.payment_date)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-700">{invoice.customer_name}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-sm font-semibold text-gray-900">
                            {formatCurrency(Number(invoice.total_amount))}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {invoice.bank_account_id ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                              <CreditCard className="w-3 h-3 mr-1" />
                              {invoice.bank_account_id}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {getCfdiStatusBadge(invoice)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CfdiGlobal;
