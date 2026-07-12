import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Calendar, Loader as Loader2, Trash2, Calculator, ChevronDown, ChevronUp, FileText, Receipt, Download, Send } from 'lucide-react';
import { payrollService } from '../../services/payrollService';
import { payrollConfigService } from '../../services/payrollConfigService';
import { cfdiNominaService } from '../../services/cfdiNominaService';
import { expenseService } from '../../services/expenseService';
import { supabase } from '../../config/supabase';
import { PayrollPeriod, EmployeePayroll } from '../../types/payroll';
import CfdiPreviewModal from '../../components/nomina/CfdiPreviewModal';

interface PayrollCalculation {
  id: string;
  employee_id: string;
  employee_name?: string;
  salario_base_diario: number;
  sdi: number;
  days_paid: number;
  days_worked: number;
  sueldo: number;
  total_percepciones: number;
  total_deducciones: number;
  total_neto: number;
  total_costo_patron: number;
  imss_empleado: number;
  isr_retenido: number;
  subsidio_empleo: number;
  status: string;
  cfdi_uuid: string | null;
  facturama_cfdi_id?: string | null;
  employee?: EmployeePayroll;
}

const Periodos: React.FC = () => {
  const navigate = useNavigate();
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [calculating, setCalculating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [expandedPeriod, setExpandedPeriod] = useState<string | null>(null);
  const [calculations, setCalculations] = useState<PayrollCalculation[]>([]);
  const [loadingCalcs, setLoadingCalcs] = useState(false);

  const [newQuincena, setNewQuincena] = useState<1 | 2>(1);
  const [newMonth, setNewMonth] = useState(new Date().getMonth() + 1);

  const [cfdiModalCalc, setCfdiModalCalc] = useState<PayrollCalculation | null>(null);
  const [cfdiModalPeriod, setCfdiModalPeriod] = useState<PayrollPeriod | null>(null);
  const [expenseRegistered, setExpenseRegistered] = useState<Set<string>>(new Set());
  const [ccEmail, setCcEmail] = useState('yellowdyemx@gmail.com');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [sendModalCalc, setSendModalCalc] = useState<PayrollCalculation | null>(null);
  const [sendToEmail, setSendToEmail] = useState('');
  const [sendCcEmail, setSendCcEmail] = useState('');

  useEffect(() => { loadPeriods(); loadCcEmail(); }, [selectedYear]);

  const loadPeriods = async () => {
    try {
      setLoading(true);
      const data = await payrollService.getPeriods(selectedYear);
      setPeriods(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCcEmail = async () => {
    try {
      const config = await payrollConfigService.getConfig();
      if (config?.cfdi_cc_email) {
        setCcEmail(config.cfdi_cc_email);
      }
    } catch {}
  };

  const handleCreateQuincena = async () => {
    try {
      setCreating(true);
      setError(null);

      const month = newMonth;
      const year = selectedYear;
      const periodNumber = (month - 1) * 2 + newQuincena;

      const startDate = newQuincena === 1
        ? `${year}-${month.toString().padStart(2, '0')}-01`
        : `${year}-${month.toString().padStart(2, '0')}-16`;

      const endDay = newQuincena === 1
        ? 15
        : new Date(year, month, 0).getDate();
      const endDate = `${year}-${month.toString().padStart(2, '0')}-${endDay.toString().padStart(2, '0')}`;

      const paymentDate = endDate;

      const { error: insertError } = await supabase
        .from('payroll_periods')
        .insert([{
          period_number: periodNumber,
          period_year: year,
          period_type: 'ordinaria',
          start_date: startDate,
          end_date: endDate,
          payment_date: paymentDate,
          status: 'open',
          total_employees: 0,
          total_gross: 0,
          total_deductions: 0,
          total_net: 0,
          total_employer_cost: 0,
        }]);

      if (insertError) throw new Error(insertError.message);
      setSuccess('Quincena creada');
      setTimeout(() => setSuccess(null), 3000);
      await loadPeriods();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCalculate = async (periodId: string) => {
    try {
      setCalculating(periodId);
      setError(null);
      await payrollService.runCalculationsForPeriod(periodId);
      setSuccess('Calculo ejecutado correctamente');
      setTimeout(() => setSuccess(null), 3000);
      await loadPeriods();
      if (expandedPeriod === periodId) {
        await loadCalculations(periodId);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCalculating(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar este periodo y sus calculos?')) return;
    try {
      await payrollService.deletePeriod(id);
      if (expandedPeriod === id) setExpandedPeriod(null);
      await loadPeriods();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleExpand = async (periodId: string) => {
    if (expandedPeriod === periodId) {
      setExpandedPeriod(null);
      return;
    }
    setExpandedPeriod(periodId);
    await loadCalculations(periodId);
  };

  const loadCalculations = async (periodId: string) => {
    try {
      setLoadingCalcs(true);
      const { data, error: fetchError } = await supabase
        .from('payroll_calculations')
        .select('*, employee:employees(*)')
        .eq('period_id', periodId)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;

      const { data: cfdis } = await supabase
        .from('payroll_cfdis')
        .select('calculation_id, facturama_cfdi_id')
        .eq('period_id', periodId)
        .eq('status', 'stamped');

      const cfdiMap = new Map((cfdis || []).map((c: any) => [c.calculation_id, c.facturama_cfdi_id]));

      setCalculations((data || []).map((c: any) => ({
        ...c,
        employee_name: c.employee?.nombre || 'Sin nombre',
        facturama_cfdi_id: cfdiMap.get(c.id) || null,
      })));
    } catch (err: any) {
      setCalculations([]);
    } finally {
      setLoadingCalcs(false);
    }
  };

  const handleTimbrar = (calc: PayrollCalculation) => {
    const period = periods.find(p => p.id === expandedPeriod);
    if (!period) return;
    setCfdiModalCalc(calc);
    setCfdiModalPeriod(period);
  };

  const handleRestamp = async (calc: PayrollCalculation) => {
    if (!confirm('Esto eliminara el CFDI anterior y permitira re-timbrar. Continuar?')) return;
    try {
      setError(null);
      await cfdiNominaService.resetForRestamp(calc.id);
      setSuccess('Listo para re-timbrar');
      setTimeout(() => setSuccess(null), 3000);
      if (expandedPeriod) await loadCalculations(expandedPeriod);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRegisterExpense = async (calc: PayrollCalculation) => {
    const period = periods.find(p => p.id === expandedPeriod);
    if (!period) return;

    try {
      setError(null);
      await expenseService.createExpense({
        expense_name: `Nomina ${calc.employee_name} - ${getPeriodLabel(period)}`,
        expense_date: period.payment_date,
        expense_concept_id: 'EC1',
        supplier_id: null,
        expense_subtotal: calc.total_neto,
        expense_isr: 0,
        expense_iva: 0,
        expense_total: calc.total_neto,
        bank_account_id: 'BA1',
      });

      setExpenseRegistered(prev => new Set(prev).add(calc.id));
      setSuccess('Gasto registrado en contabilidad');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDownloadPdf = async (calc: PayrollCalculation) => {
    if (!calc.facturama_cfdi_id) return;
    try {
      setDownloading(calc.id);
      setError(null);
      const blob = await cfdiNominaService.downloadCfdiPdf(calc.facturama_cfdi_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Recibo-Nomina-${(calc.employee_name || 'empleado').replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDownloading(null);
    }
  };

  const handleOpenSendModal = (calc: PayrollCalculation) => {
    setSendModalCalc(calc);
    setSendToEmail(calc.employee?.email || '');
    setSendCcEmail(ccEmail);
  };

  const handleSendEmail = async () => {
    if (!sendModalCalc?.facturama_cfdi_id) return;
    try {
      setSending(sendModalCalc.id);
      setError(null);
      await cfdiNominaService.sendCfdiByEmail(
        sendModalCalc.facturama_cfdi_id,
        sendToEmail,
        sendCcEmail || null,
        sendModalCalc.employee_name || 'Empleado'
      );
      setSendModalCalc(null);
      setSuccess('Recibo enviado por email');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      open: 'bg-blue-100 text-blue-700',
      calculated: 'bg-amber-100 text-amber-700',
      stamped: 'bg-green-100 text-green-700',
      closed: 'bg-gray-100 text-gray-600',
    };
    const labels: Record<string, string> = {
      open: 'Abierto',
      calculated: 'Calculado',
      stamped: 'Timbrado',
      closed: 'Cerrado',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.open}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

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
            <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-blue-100 p-3 rounded-xl">
              <Calendar className="w-7 h-7 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Periodos de Nomina</h1>
              <p className="text-gray-600 mt-1">Crear quincenas, calcular y timbrar nomina</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>}
        {success && <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">{success}</div>}

        {/* Create Period Controls */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Crear Nueva Quincena</h3>
          <div className="flex items-end space-x-4 flex-wrap gap-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Ano</label>
              <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Mes</label>
              <select value={newMonth} onChange={(e) => setNewMonth(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {meses.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Quincena</label>
              <select value={newQuincena} onChange={(e) => setNewQuincena(Number(e.target.value) as 1 | 2)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                <option value={1}>1a Quincena (1-15)</option>
                <option value={2}>2a Quincena (16-fin)</option>
              </select>
            </div>
            <button
              onClick={handleCreateQuincena}
              disabled={creating}
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-medium rounded-lg text-sm transition-colors"
            >
              {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Crear
            </button>
          </div>
        </div>

        {/* Periods List */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
          ) : periods.length === 0 ? (
            <div className="text-center py-16">
              <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600">No hay periodos para {selectedYear}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {periods.map((period) => (
                <div key={period.id}>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-4 flex-1 min-w-0">
                      <button onClick={() => toggleExpand(period.id)} className="p-1 text-gray-400 hover:text-gray-600">
                        {expandedPeriod === period.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{getPeriodLabel(period)}</p>
                        <p className="text-xs text-gray-500">{period.start_date} al {period.end_date}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-xs text-gray-500">{period.total_employees} emp</span>
                      <span className="text-sm font-medium text-gray-900 w-28 text-right">{formatCurrency(period.total_net)}</span>
                      {getStatusBadge(period.status)}
                      <div className="flex items-center space-x-1">
                        {(period.status === 'open' || period.status === 'calculated') && (
                          <button
                            onClick={() => handleCalculate(period.id)}
                            disabled={calculating === period.id}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-50"
                            title="Calcular nomina"
                          >
                            {calculating === period.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                          </button>
                        )}
                        {period.status === 'open' && (
                          <button onClick={() => handleDelete(period.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" title="Eliminar">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded calculation details */}
                  {expandedPeriod === period.id && (
                    <div className="px-4 pb-4 bg-gray-50 border-t border-gray-100">
                      {loadingCalcs ? (
                        <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-blue-500" /></div>
                      ) : calculations.length === 0 ? (
                        <p className="text-sm text-gray-500 py-6 text-center">Sin calculos. Presione el boton de calculadora para ejecutar la nomina.</p>
                      ) : (
                        <div className="overflow-x-auto mt-3">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-gray-200">
                                <th className="py-2 text-left font-semibold text-gray-600">Empleado</th>
                                <th className="py-2 text-right font-semibold text-gray-600">Salario Base</th>
                                <th className="py-2 text-right font-semibold text-gray-600">IMSS Emp</th>
                                <th className="py-2 text-right font-semibold text-gray-600">ISR</th>
                                <th className="py-2 text-right font-semibold text-gray-600">Retenciones</th>
                                <th className="py-2 text-right font-semibold text-gray-600">Neto a Pagar</th>
                                <th className="py-2 text-center font-semibold text-gray-600">CFDI</th>
                                <th className="py-2 text-center font-semibold text-gray-600">Acciones</th>
                                <th className="py-2 text-center font-semibold text-gray-600">Gasto</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {calculations.map(calc => (
                                <tr key={calc.id} className="hover:bg-white">
                                  <td className="py-2 text-gray-900 font-medium">{calc.employee_name}</td>
                                  <td className="py-2 text-right text-gray-700">{formatCurrency(calc.sueldo)}</td>
                                  <td className="py-2 text-right text-gray-700">{formatCurrency(calc.imss_empleado)}</td>
                                  <td className="py-2 text-right text-gray-700">{formatCurrency(calc.isr_retenido)}</td>
                                  <td className="py-2 text-right text-red-600">{formatCurrency(calc.total_deducciones)}</td>
                                  <td className="py-2 text-right text-gray-900 font-semibold">{formatCurrency(calc.total_neto)}</td>
                                  <td className="py-2 text-center">
                                    {calc.cfdi_uuid ? (
                                      <div className="inline-flex items-center gap-1">
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700">Timbrado</span>
                                        <button
                                          onClick={() => handleRestamp(calc)}
                                          className="text-[9px] text-gray-400 hover:text-red-500 underline"
                                          title="Resetear para re-timbrar"
                                        >
                                          Re-timbrar
                                        </button>
                                      </div>
                                    ) : calc.status === 'calculated' ? (
                                      <button
                                        onClick={() => handleTimbrar(calc)}
                                        className="inline-flex items-center px-2 py-1 text-[10px] font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded transition-colors"
                                      >
                                        <FileText className="w-3 h-3 mr-1" />
                                        Timbrar
                                      </button>
                                    ) : (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </td>
                                  <td className="py-2 text-center">
                                    {calc.facturama_cfdi_id ? (
                                      <div className="inline-flex items-center space-x-1">
                                        <button
                                          onClick={() => handleDownloadPdf(calc)}
                                          disabled={downloading === calc.id}
                                          className="p-1 text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50"
                                          title="Descargar PDF"
                                        >
                                          {downloading === calc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                                        </button>
                                        <button
                                          onClick={() => handleOpenSendModal(calc)}
                                          disabled={sending === calc.id}
                                          className="p-1 text-teal-600 hover:bg-teal-50 rounded disabled:opacity-50"
                                          title="Enviar por email"
                                        >
                                          {sending === calc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </td>
                                  <td className="py-2 text-center">
                                    {expenseRegistered.has(calc.id) ? (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-700">Registrado</span>
                                    ) : (calc.status === 'calculated' || calc.status === 'stamped') ? (
                                      <button
                                        onClick={() => handleRegisterExpense(calc)}
                                        className="inline-flex items-center px-2 py-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                                      >
                                        <Receipt className="w-3 h-3 mr-1" />
                                        Gasto
                                      </button>
                                    ) : (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-gray-300 font-semibold">
                                <td className="py-2 text-gray-900">Total ({calculations.length})</td>
                                <td className="py-2 text-right">{formatCurrency(calculations.reduce((s, c) => s + c.sueldo, 0))}</td>
                                <td className="py-2 text-right">{formatCurrency(calculations.reduce((s, c) => s + c.imss_empleado, 0))}</td>
                                <td className="py-2 text-right">{formatCurrency(calculations.reduce((s, c) => s + c.isr_retenido, 0))}</td>
                                <td className="py-2 text-right text-red-600">{formatCurrency(calculations.reduce((s, c) => s + c.total_deducciones, 0))}</td>
                                <td className="py-2 text-right">{formatCurrency(calculations.reduce((s, c) => s + c.total_neto, 0))}</td>
                                <td></td>
                                <td></td>
                                <td></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CFDI Preview Modal */}
      {cfdiModalCalc && cfdiModalPeriod && (
        <CfdiPreviewModal
          calculation={cfdiModalCalc}
          period={cfdiModalPeriod}
          onClose={() => { setCfdiModalCalc(null); setCfdiModalPeriod(null); }}
          onStamped={() => {
            setCfdiModalCalc(null);
            setCfdiModalPeriod(null);
            if (expandedPeriod) loadCalculations(expandedPeriod);
            setSuccess('CFDI timbrado exitosamente');
            setTimeout(() => setSuccess(null), 3000);
          }}
        />
      )}

      {/* Send Email Modal */}
      {sendModalCalc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSendModalCalc(null)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-base font-bold text-gray-900 mb-1">Enviar Recibo por Email</h3>
            <p className="text-xs text-gray-500 mb-4">{sendModalCalc.employee_name}</p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Enviar a (empleado)</label>
                <input
                  type="email"
                  value={sendToEmail}
                  onChange={e => setSendToEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="email@ejemplo.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">CC (copia)</label>
                <input
                  type="email"
                  value={sendCcEmail}
                  onChange={e => setSendCcEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="cc@ejemplo.com"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-5">
              <button
                onClick={() => setSendModalCalc(null)}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleSendEmail}
                disabled={!sendToEmail || sending === sendModalCalc.id}
                className="inline-flex items-center px-4 py-2 text-sm bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition-colors"
              >
                {sending === sendModalCalc.id ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Enviar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Periodos;
