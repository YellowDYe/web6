import React, { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, Loader as Loader2, Calendar, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react';
import { satDescargaService } from '../../services/satDescargaService';
import { generateCfdiExcel } from '../../utils/cfdiExcelExport';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const CfdiExcelReport: React.FC = () => {
  const [availableMonths, setAvailableMonths] = useState<{ year: number; month: number }[]>([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMonths, setLoadingMonths] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAvailableMonths();
  }, []);

  const loadAvailableMonths = async () => {
    try {
      setLoadingMonths(true);
      const months = await satDescargaService.getAvailableMonths();
      setAvailableMonths(months);
      if (months.length > 0) {
        setSelectedMonth(`${months[0].year}-${months[0].month}`);
      }
    } catch (err) {
      console.error('Error loading available months:', err);
    } finally {
      setLoadingMonths(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedMonth) {
      setError('Selecciona un mes');
      return;
    }

    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = parseInt(yearStr);
    const month = parseInt(monthStr);

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const { emitidos, recibidos } = await satDescargaService.getCfdisByMonth(year, month);

      if (emitidos.length === 0 && recibidos.length === 0) {
        setError('No se encontraron CFDI vigentes para el mes seleccionado');
        return;
      }

      generateCfdiExcel({ year, month, emitidos, recibidos });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al generar el reporte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center space-x-3 mb-5">
        <div className="bg-teal-100 p-2 rounded-lg">
          <FileSpreadsheet className="w-5 h-5 text-teal-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Reporte CFDI Mensual (Excel)</h3>
          <p className="text-sm text-gray-500">Descarga un reporte con emitidos (ingresos) y recibidos (gastos) con desglose de impuestos</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
        <div className="w-full sm:w-64">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <Calendar className="w-3.5 h-3.5 inline-block mr-1 text-gray-400" />
            Mes
          </label>
          {loadingMonths ? (
            <div className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando meses...
            </div>
          ) : availableMonths.length === 0 ? (
            <div className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-400">
              No hay CFDI descargados
            </div>
          ) : (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all bg-white"
            >
              {availableMonths.map(({ year, month }) => (
                <option key={`${year}-${month}`} value={`${year}-${month}`}>
                  {MONTH_NAMES[month - 1]} {year}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !selectedMonth || availableMonths.length === 0}
          className="inline-flex items-center px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generando...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Descargar Reporte
            </>
          )}
        </button>
      </div>

      {success && (
        <div className="mt-4 flex items-center space-x-2 text-teal-700 bg-teal-50 px-3 py-2 rounded-lg border border-teal-200">
          <CheckCircle className="w-4 h-4" />
          <span className="text-sm font-medium">Reporte descargado correctamente</span>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center space-x-2 text-red-700 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}
    </div>
  );
};

export default CfdiExcelReport;
