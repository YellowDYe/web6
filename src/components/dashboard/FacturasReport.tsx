import React, { useState, useEffect } from 'react';
import { FileText, Loader as Loader2, Calendar, Download, CircleCheck as CheckCircle, Circle as XCircle, ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react';
import { TimePeriod } from './ExpensesByCategoryChart';
import { cfdiReportService, CfdiRecord, CfdiReportTotals } from '../../services/cfdiReportService';

interface FacturasReportProps {
  periodLabel?: string;
  onPeriodChange?: (period: TimePeriod) => void;
  selectedPeriod?: TimePeriod;
  customStartDate?: Date | null;
  customEndDate?: Date | null;
  onShowDatePicker?: () => void;
}

const ITEMS_PER_PAGE = 20;

const periodOptions: { value: TimePeriod; label: string }[] = [
  { value: 'current_month', label: 'Mes actual' },
  { value: 'prior_month', label: 'Mes anterior' },
  { value: 'last_3_months', label: 'Últimos 3 meses' },
  { value: 'last_6_months', label: 'Últimos 6 meses' },
  { value: 'last_12_months', label: 'Últimos 12 meses' },
  { value: 'last_7_days', label: 'Últimos 7 días' },
  { value: 'last_14_days', label: 'Últimos 14 días' },
  { value: 'all_time', label: 'Todo el tiempo' },
  { value: 'custom', label: 'Rango personalizado...' },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="ml-1 p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
      title="Copiar UUID"
    >
      {copied ? <Check size={11} className="text-green-600" /> : <Copy size={11} />}
    </button>
  );
}

const FacturasReport: React.FC<FacturasReportProps> = ({
  periodLabel,
  onPeriodChange,
  selectedPeriod = 'current_month',
  customStartDate,
  customEndDate,
  onShowDatePicker,
}) => {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<CfdiRecord[]>([]);
  const [totals, setTotals] = useState<CfdiReportTotals>({
    totalIssued: 0,
    totalCancelled: 0,
    totalSubtotal: 0,
    totalDiscount: 0,
    totalTax: 0,
    totalAmount: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedPeriod, records.length]);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await cfdiReportService.getCfdiReport(
          selectedPeriod,
          customStartDate,
          customEndDate
        );
        setRecords(data.records);
        setTotals(data.totals);
      } catch (err) {
        setError('Error al cargar el reporte de facturas.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [selectedPeriod, customStartDate, customEndDate]);

  const totalPages = Math.ceil(records.length / ITEMS_PER_PAGE);
  const paginatedRecords = records.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleExportCsv = () => {
    const headers = [
      'Fecha',
      'Folio Fiscal (UUID)',
      'No. Ticket(s)',
      'Cliente',
      'RFC',
      'Razón Social',
      'Régimen Fiscal',
      'Uso CFDI',
      'Subtotal',
      'Descuento',
      'IVA',
      'Total',
      'Estatus',
    ];

    const rows = records.map(r => [
      formatDate(r.cfdi_date),
      r.cfdi_uuid || '',
      r.invoice_numbers.join('; '),
      r.customer_name || '',
      r.customer_rfc || '',
      r.customer_billing_name || '',
      r.customer_tax_regime || '',
      r.customer_cfdi_use || '',
      r.subtotal.toFixed(2),
      r.discount_amount.toFixed(2),
      r.tax_amount.toFixed(2),
      r.total_amount.toFixed(2),
      r.cfdi_status === 'active' ? 'Vigente' : 'Cancelado',
    ]);

    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `facturas-cfdi-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const currentPeriodLabel =
    periodLabel ||
    periodOptions.find(o => o.value === selectedPeriod)?.label ||
    'Período seleccionado';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <FileText size={20} className="text-blue-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Facturas CFDI 4.0</h3>
              <p className="text-xs text-gray-500 mt-0.5">{currentPeriodLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={selectedPeriod}
                onChange={e => {
                  const val = e.target.value as TimePeriod;
                  if (val === 'custom') {
                    onShowDatePicker?.();
                  }
                  onPeriodChange?.(val);
                }}
                className="appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium rounded-lg px-3 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
              >
                {periodOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Calendar
                size={13}
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>

            {records.length > 0 && (
              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-medium border border-gray-200 rounded-lg px-3 py-2 transition-colors"
              >
                <Download size={13} />
                Exportar CSV
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-gray-100 border-b border-gray-100">
        {[
          {
            label: 'Vigentes',
            value: totals.totalIssued.toString(),
            isCurrency: false,
            color: 'text-green-600',
            bg: 'bg-green-50',
          },
          {
            label: 'Canceladas',
            value: totals.totalCancelled.toString(),
            isCurrency: false,
            color: 'text-red-500',
            bg: 'bg-red-50',
          },
          {
            label: 'Subtotal',
            value: formatCurrency(totals.totalSubtotal),
            isCurrency: true,
            color: 'text-gray-900',
            bg: 'bg-white',
          },
          {
            label: 'Descuentos',
            value: formatCurrency(totals.totalDiscount),
            isCurrency: true,
            color: 'text-orange-600',
            bg: 'bg-white',
          },
          {
            label: 'IVA Total',
            value: formatCurrency(totals.totalTax),
            isCurrency: true,
            color: 'text-blue-600',
            bg: 'bg-white',
          },
          {
            label: 'Total Facturado',
            value: formatCurrency(totals.totalAmount),
            isCurrency: true,
            color: 'text-gray-900',
            bg: 'bg-white',
          },
        ].map(card => (
          <div key={card.label} className={`${card.bg} px-4 py-4`}>
            <p className="text-xs text-gray-500 font-medium mb-1">{card.label}</p>
            <p className={`text-sm font-bold ${card.color} truncate`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-blue-500" />
          <span className="ml-2 text-sm text-gray-500">Cargando facturas...</span>
        </div>
      ) : error ? (
        <div className="py-10 text-center text-sm text-red-500">{error}</div>
      ) : records.length === 0 ? (
        <div className="py-16 text-center">
          <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <FileText size={24} className="text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-500">Sin facturas en este período</p>
          <p className="text-xs text-gray-400 mt-1">
            Los CFDI generados aparecerán aquí automáticamente
          </p>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Fecha
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Folio Fiscal (UUID)
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Ticket(s)
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Cliente
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    RFC
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Subtotal
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    IVA
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Total
                  </th>
                  <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">
                    Estatus
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedRecords.map(record => (
                  <tr
                    key={record.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      record.cfdi_status === 'cancelled' ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {formatDate(record.cfdi_date)}
                    </td>
                    <td className="px-4 py-3">
                      {record.cfdi_uuid ? (
                        <div className="flex items-center">
                          <span className="font-mono text-xs text-gray-500 truncate max-w-[180px]" title={record.cfdi_uuid}>
                            {record.cfdi_uuid}
                          </span>
                          <CopyButton text={record.cfdi_uuid} />
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-700 whitespace-nowrap">
                      {record.invoice_numbers.join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-gray-800 truncate max-w-[160px]">
                        {record.customer_name || '—'}
                      </p>
                      <p className="text-xs text-gray-400 truncate max-w-[160px]">
                        {record.customer_billing_name || ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-600 whitespace-nowrap">
                      {record.customer_rfc || '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-gray-700 whitespace-nowrap">
                      {formatCurrency(record.subtotal)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-blue-600 whitespace-nowrap">
                      {formatCurrency(record.tax_amount)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-gray-900 whitespace-nowrap">
                      {formatCurrency(record.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {record.cfdi_status === 'active' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                          <CheckCircle size={10} />
                          Vigente
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                          <XCircle size={10} />
                          Cancelado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">
                Mostrando{' '}
                <span className="font-medium">
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, records.length)}
                </span>{' '}
                de <span className="font-medium">{records.length}</span> facturas
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let page: number;
                  if (totalPages <= 5) {
                    page = i + 1;
                  } else if (currentPage <= 3) {
                    page = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i;
                  } else {
                    page = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 text-xs rounded-md font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FacturasReport;
