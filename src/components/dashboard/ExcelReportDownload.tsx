import React, { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, Loader as Loader2, Calendar, Building2, CircleCheck as CheckCircle } from 'lucide-react';
import { bankAccountService } from '../../services/bankAccountService';
import { financialService } from '../../services/financialService';
import { generateFinancialExcel } from '../../utils/excelExport';
import { BankAccount } from '../../types/bankAccount';

type ReportType = 'both' | 'income' | 'expenses';

const ExcelReportDownload: React.FC = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [reportType, setReportType] = useState<ReportType>('both');
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAccounts();
    setDefaultDates();
  }, []);

  const loadAccounts = async () => {
    try {
      const data = await bankAccountService.getAccounts();
      setAccounts(data);
    } catch (err) {
      console.error('Error loading accounts:', err);
    }
  };

  const setDefaultDates = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    setStartDate(formatInputDate(firstDay));
    setEndDate(formatInputDate(now));
  };

  const formatInputDate = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatDisplayDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  };

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      setError('Selecciona un rango de fechas');
      return;
    }

    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T23:59:59');

    if (start > end) {
      setError('La fecha de inicio debe ser anterior a la fecha final');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const result = await financialService.getExcelReportData(
        start,
        end,
        bankAccountId || undefined
      );

      const includeIncome = reportType === 'both' || reportType === 'income';
      const includeExpenses = reportType === 'both' || reportType === 'expenses';

      const incomeData = includeIncome ? result.incomes : undefined;
      const expenseData = includeExpenses ? result.expenses : undefined;

      if ((!incomeData || incomeData.length === 0) && (!expenseData || expenseData.length === 0)) {
        setError('No se encontraron datos para el rango y filtros seleccionados');
        return;
      }

      const selectedAccountName = bankAccountId
        ? accounts.find(a => a.account_id === bankAccountId)?.account_name || bankAccountId
        : 'Todas las cuentas';

      generateFinancialExcel({
        startDate: formatDisplayDate(startDate),
        endDate: formatDisplayDate(endDate),
        bankAccountName: selectedAccountName,
        incomeData,
        expenseData,
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al generar el reporte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
      <div className="flex items-center space-x-3 mb-5">
        <div className="bg-emerald-100 p-2 rounded-lg">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Descargar Reporte Excel</h3>
          <p className="text-sm text-gray-500">Genera un archivo .xlsx con ingresos y/o gastos</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <Calendar className="w-3.5 h-3.5 inline-block mr-1 text-gray-400" />
            Fecha Inicio
          </label>
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <Calendar className="w-3.5 h-3.5 inline-block mr-1 text-gray-400" />
            Fecha Fin
          </label>
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <Building2 className="w-3.5 h-3.5 inline-block mr-1 text-gray-400" />
            Cuenta Bancaria
          </label>
          <select
            value={bankAccountId}
            onChange={e => setBankAccountId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
          >
            <option value="">Todas las cuentas</option>
            {accounts.map(account => (
              <option key={account.id} value={account.account_id}>
                {account.account_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 inline-block mr-1 text-gray-400" />
            Tipo de Reporte
          </label>
          <select
            value={reportType}
            onChange={e => setReportType(e.target.value as ReportType)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
          >
            <option value="both">Ingresos y Gastos</option>
            <option value="income">Solo Ingresos</option>
            <option value="expenses">Solo Gastos</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <button
          onClick={handleGenerate}
          disabled={loading || !startDate || !endDate}
          className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generando...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Generar y Descargar
            </>
          )}
        </button>

        {success && (
          <div className="flex items-center space-x-2 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Reporte descargado correctamente</span>
          </div>
        )}

        {error && (
          <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExcelReportDownload;
