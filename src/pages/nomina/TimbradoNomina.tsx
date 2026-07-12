import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Loader as Loader2, Download } from 'lucide-react';
import { cfdiNominaService } from '../../services/cfdiNominaService';
import { payrollService } from '../../services/payrollService';
import { PayrollPeriod } from '../../types/payroll';
import { PayrollCfdi } from '../../types/cfdiNomina';

const TimbradoNomina: React.FC = () => {
  const navigate = useNavigate();
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [cfdis, setCfdis] = useState<PayrollCfdi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadPeriods(); }, []);
  useEffect(() => { if (selectedPeriodId) loadCfdis(); }, [selectedPeriodId]);

  const loadPeriods = async () => {
    try {
      const data = await payrollService.getPeriods();
      const stamped = data.filter(p => p.status === 'stamped' || p.status === 'closed');
      setPeriods(stamped);
      if (stamped.length > 0) setSelectedPeriodId(stamped[0].id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCfdis = async () => {
    try {
      const data = await cfdiNominaService.getCfdisForPeriod(selectedPeriodId);
      setCfdis(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      stamped: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-600',
    };
    const labels: Record<string, string> = {
      stamped: 'Timbrado',
      cancelled: 'Cancelado',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const getPeriodLabel = (period: PayrollPeriod) => {
    const monthIndex = Math.ceil(period.period_number / 2) - 1;
    const quincenal = period.period_number % 2 === 1 ? '1a Qna' : '2a Qna';
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${quincenal} ${meses[monthIndex]} ${period.period_year}`;
    }
    return `Periodo ${period.period_number}/${period.period_year}`;
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-teal-100 p-3 rounded-xl">
              <FileText className="w-7 h-7 text-teal-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Historial de CFDIs</h1>
              <p className="text-gray-600 mt-1">Recibos de nomina timbrados previamente</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
        )}

        {/* Period Filter */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex items-center space-x-3">
            <label className="text-sm font-medium text-gray-700">Periodo:</label>
            <select
              value={selectedPeriodId}
              onChange={e => setSelectedPeriodId(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500"
            >
              {periods.length === 0 && <option value="">Sin periodos timbrados</option>}
              {periods.map(p => (
                <option key={p.id} value={p.id}>
                  {getPeriodLabel(p)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* CFDIs Table */}
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200 py-16 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
          </div>
        ) : cfdis.length > 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Empleado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">UUID</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Fecha</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Estado</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cfdis.map(cfdi => (
                  <tr key={cfdi.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {cfdi.employee?.nombre || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono">
                      {cfdi.cfdi_uuid ? cfdi.cfdi_uuid.substring(0, 16) + '...' : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {formatCurrency(cfdi.total)}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">
                      {cfdi.stamped_at ? new Date(cfdi.stamped_at).toLocaleDateString('es-MX') : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">{getStatusBadge(cfdi.status)}</td>
                    <td className="px-4 py-3 text-center">
                      {cfdi.pdf_url && (
                        <a href={cfdi.pdf_url} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-700">
                          <Download className="w-4 h-4 inline" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No hay recibos timbrados para este periodo</p>
            <p className="text-sm text-gray-400 mt-1">Los CFDIs se generan desde la seccion de Periodos</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TimbradoNomina;
