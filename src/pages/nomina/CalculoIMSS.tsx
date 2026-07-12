import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Loader as Loader2, Calculator, CircleAlert as AlertCircle, Plus, Trash2, ChevronDown, ChevronUp, Lock, Receipt } from 'lucide-react';
import { supabase } from '../../config/supabase';
import { payrollConfigService } from '../../services/payrollConfigService';
import { PayrollConfig } from '../../types/payroll';

interface IMSSPeriod {
  id: string;
  period_type: string;
  period_number: number;
  period_year: number;
  start_date: string;
  end_date: string;
  status: string;
  total_employees: number;
  total_amount: number;
  uma_diario: number | null;
  salario_minimo_diario: number | null;
  prima_riesgo: number | null;
  calculated_at: string | null;
  closed_at: string | null;
}

interface IMSSCalcRow {
  id: string;
  employee_id: string;
  sdi: number;
  dias_cotizados: number;
  jornada_type: string;
  dias_semana: number;
  horas_jornada: number;
  cuota_fija: number;
  eym_excedente: number;
  eym_prestaciones: number;
  eym_gastos_medicos: number;
  iv: number;
  rt: number;
  guarderia: number;
  retiro: number;
  ceav: number;
  infonavit: number;
  total: number;
  employee?: { nombre: string };
}

type PeriodType = 'mensual' | 'bimestral';

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const bimestres = ['Ene-Feb', 'Mar-Abr', 'May-Jun', 'Jul-Ago', 'Sep-Oct', 'Nov-Dic'];

const CalculoIMSS: React.FC = () => {
  const navigate = useNavigate();
  const [periods, setPeriods] = useState<IMSSPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [calculating, setCalculating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [config, setConfig] = useState<PayrollConfig | null>(null);

  const [newType, setNewType] = useState<PeriodType>('mensual');
  const [newMonth, setNewMonth] = useState(new Date().getMonth() + 1);
  const [newBimestre, setNewBimestre] = useState(Math.floor(new Date().getMonth() / 2) + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [expandedPeriod, setExpandedPeriod] = useState<string | null>(null);
  const [calculations, setCalculations] = useState<IMSSCalcRow[]>([]);
  const [loadingCalcs, setLoadingCalcs] = useState(false);
  const [expenseRegistered, setExpenseRegistered] = useState<Set<string>>(new Set());

  useEffect(() => {
    payrollConfigService.getConfig().then(setConfig);
    loadPeriods();
  }, [selectedYear]);

  const loadPeriods = async () => {
    try {
      setLoading(true);
      const { data, error: fetchErr } = await supabase
        .from('imss_periods')
        .select('*')
        .eq('period_year', selectedYear)
        .order('period_type', { ascending: true })
        .order('period_number', { ascending: false });

      if (fetchErr) throw new Error(fetchErr.message);
      setPeriods(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (month: number, year: number) => new Date(year, month, 0).getDate();

  const handleCreate = async () => {
    try {
      setCreating(true);
      setError(null);

      const periodNumber = newType === 'mensual' ? newMonth : newBimestre;

      let startDate: string;
      let endDate: string;

      if (newType === 'mensual') {
        startDate = `${selectedYear}-${newMonth.toString().padStart(2, '0')}-01`;
        const lastDay = getDaysInMonth(newMonth, selectedYear);
        endDate = `${selectedYear}-${newMonth.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
      } else {
        const m1 = (newBimestre - 1) * 2 + 1;
        const m2 = m1 + 1;
        startDate = `${selectedYear}-${m1.toString().padStart(2, '0')}-01`;
        const lastDay = getDaysInMonth(m2, selectedYear);
        endDate = `${selectedYear}-${m2.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
      }

      const { error: insertErr } = await supabase
        .from('imss_periods')
        .insert([{
          period_type: newType,
          period_number: periodNumber,
          period_year: selectedYear,
          start_date: startDate,
          end_date: endDate,
          status: 'open',
        }]);

      if (insertErr) throw new Error(insertErr.message);
      setSuccess('Periodo creado');
      setTimeout(() => setSuccess(null), 3000);
      await loadPeriods();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCalculate = async (periodId: string) => {
    if (!config) {
      setError('Configuracion patronal no establecida');
      return;
    }

    try {
      setCalculating(periodId);
      setError(null);

      const period = periods.find(p => p.id === periodId);
      if (!period) throw new Error('Periodo no encontrado');

      const { data: employees, error: empErr } = await supabase
        .from('employees')
        .select('id, nombre, sdi, salario_base_diario, sueldo_bruto, is_active, tipo_jornada, horas_jornada, dias_jornada_semana')
        .eq('is_active', true);

      if (empErr) throw new Error(empErr.message);
      if (!employees || employees.length === 0) throw new Error('No hay empleados activos');

      const uma = config.uma_diario;
      const topeSdi = uma * 25;
      const primaRiesgo = config.prima_riesgo;
      const ceavPatron = config.ceav_patron_porcentaje || 3.150;

      // Calculate calendar days in the period
      const pStart = new Date(period.start_date + 'T00:00:00');
      const pEnd = new Date(period.end_date + 'T00:00:00');
      const calendarDays = Math.round((pEnd.getTime() - pStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      // Delete existing calculations for this period
      await supabase
        .from('imss_period_calculations')
        .delete()
        .eq('imss_period_id', periodId);

      const rows: any[] = [];

      for (const emp of employees) {
        const sdiRaw = emp.sdi || emp.salario_base_diario || (emp.sueldo_bruto / 30);
        const sdiCapped = Math.min(sdiRaw, topeSdi);

        // Jornada Reducida: prorate DAYS, not SDI (per RACERF Art. 116)
        const horas = emp.horas_jornada || 8;
        const dias = emp.dias_jornada_semana || 6;
        const isReduced = emp.tipo_jornada === 'Reducida' || (horas < 8 && dias < 6);
        const diasCotizados = isReduced
          ? parseFloat((calendarDays * (dias / 7)).toFixed(2))
          : calendarDays;
        const jornadaType = isReduced ? 'Reducida' : 'Completa';

        const excedenteBase = Math.max(0, sdiCapped - (3 * uma));

        // EMA quotas
        const cuotaFija = uma * diasCotizados * (20.40 / 100);
        const eymExcedente = excedenteBase * diasCotizados * (1.10 / 100);
        const eymPrestaciones = sdiCapped * diasCotizados * (0.70 / 100);
        const eymGastosMedicos = sdiCapped * diasCotizados * (1.05 / 100);
        const iv = sdiCapped * diasCotizados * (1.75 / 100);
        const rt = sdiCapped * diasCotizados * (primaRiesgo / 100);
        const guarderia = sdiCapped * diasCotizados * (1.00 / 100);

        // EBA quotas (only for bimestral periods)
        const retiro = period.period_type === 'bimestral' ? sdiCapped * diasCotizados * (2.00 / 100) : 0;
        const ceav = period.period_type === 'bimestral' ? sdiCapped * diasCotizados * ((ceavPatron + 1.125) / 100) : 0;
        const infonavit = period.period_type === 'bimestral' ? sdiCapped * diasCotizados * (5.00 / 100) : 0;

        const total = cuotaFija + eymExcedente + eymPrestaciones + eymGastosMedicos + iv + rt + guarderia + retiro + ceav + infonavit;

        rows.push({
          imss_period_id: periodId,
          employee_id: emp.id,
          sdi: sdiCapped,
          dias_cotizados: diasCotizados,
          jornada_type: jornadaType,
          dias_semana: dias,
          horas_jornada: horas,
          cuota_fija: parseFloat(cuotaFija.toFixed(2)),
          eym_excedente: parseFloat(eymExcedente.toFixed(2)),
          eym_prestaciones: parseFloat(eymPrestaciones.toFixed(2)),
          eym_gastos_medicos: parseFloat(eymGastosMedicos.toFixed(2)),
          iv: parseFloat(iv.toFixed(2)),
          rt: parseFloat(rt.toFixed(2)),
          guarderia: parseFloat(guarderia.toFixed(2)),
          retiro: parseFloat(retiro.toFixed(2)),
          ceav: parseFloat(ceav.toFixed(2)),
          infonavit: parseFloat(infonavit.toFixed(2)),
          total: parseFloat(total.toFixed(2)),
        });
      }

      const { error: insertErr } = await supabase
        .from('imss_period_calculations')
        .insert(rows);

      if (insertErr) throw new Error(insertErr.message);

      // Update period totals and snapshot config
      const totalAmount = rows.reduce((s, r) => s + r.total, 0);
      await supabase
        .from('imss_periods')
        .update({
          status: 'calculated',
          total_employees: rows.length,
          total_amount: parseFloat(totalAmount.toFixed(2)),
          uma_diario: config.uma_diario,
          salario_minimo_diario: config.salario_minimo_diario,
          prima_riesgo: config.prima_riesgo,
          calculated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', periodId);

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

  const handleClose = async (periodId: string) => {
    try {
      setError(null);
      await supabase
        .from('imss_periods')
        .update({ status: 'closed', closed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', periodId);
      setSuccess('Periodo cerrado');
      setTimeout(() => setSuccess(null), 3000);
      await loadPeriods();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar este periodo IMSS y sus calculos?')) return;
    try {
      await supabase.from('imss_periods').delete().eq('id', id);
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
      const { data, error: fetchErr } = await supabase
        .from('imss_period_calculations')
        .select('*, employee:employees(nombre)')
        .eq('imss_period_id', periodId)
        .order('created_at', { ascending: true });

      if (fetchErr) throw fetchErr;
      setCalculations(data || []);
    } catch {
      setCalculations([]);
    } finally {
      setLoadingCalcs(false);
    }
  };

  const handleRegisterExpense = async (periodId: string) => {
    const period = periods.find(p => p.id === periodId);
    if (!period) return;

    try {
      setError(null);
      const label = period.period_type === 'mensual'
        ? meses[period.period_number - 1]
        : bimestres[period.period_number - 1];

      const { error: expErr } = await supabase
        .from('expenses')
        .insert([{
          expense_name: `Cuotas IMSS Patronales ${label} ${period.period_year}`,
          expense_date: new Date().toISOString(),
          expense_total: period.total_amount,
          expense_subtotal: period.total_amount,
          expense_iva: 0,
          expense_isr: 0,
        }]);

      if (expErr) throw new Error(expErr.message);
      setExpenseRegistered(prev => new Set(prev).add(periodId));
      setSuccess('Gasto IMSS registrado en contabilidad');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getPeriodLabel = (period: IMSSPeriod) => {
    if (period.period_type === 'mensual') {
      return `${meses[period.period_number - 1]} ${period.period_year}`;
    }
    return `${bimestres[period.period_number - 1]} ${period.period_year}`;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      open: 'bg-blue-100 text-blue-700',
      calculated: 'bg-amber-100 text-amber-700',
      closed: 'bg-gray-100 text-gray-600',
    };
    const labels: Record<string, string> = {
      open: 'Abierto',
      calculated: 'Calculado',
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

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-rose-100 p-3 rounded-xl">
              <Shield className="w-7 h-7 text-rose-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Calculo IMSS</h1>
              <p className="text-gray-600 mt-1">Cuotas patronales mensuales (EMA) y bimestrales (EBA)</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        {success && <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">{success}</div>}

        {/* Create Period Controls */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Crear Periodo IMSS</h3>
          <div className="flex items-end flex-wrap gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
              <div className="flex rounded-lg border border-gray-300 overflow-hidden">
                <button
                  onClick={() => setNewType('mensual')}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${newType === 'mensual' ? 'bg-rose-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                >
                  Mensual
                </button>
                <button
                  onClick={() => setNewType('bimestral')}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${newType === 'bimestral' ? 'bg-rose-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                >
                  Bimestral
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {newType === 'mensual' ? 'Mes' : 'Bimestre'}
              </label>
              {newType === 'mensual' ? (
                <select value={newMonth} onChange={e => setNewMonth(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  {meses.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              ) : (
                <select value={newBimestre} onChange={e => setNewBimestre(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  {bimestres.map((b, i) => <option key={i} value={i + 1}>{b}</option>)}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Ano</label>
              <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button
              onClick={handleCreate}
              disabled={creating}
              className="inline-flex items-center px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-gray-300 text-white font-medium rounded-lg text-sm transition-colors"
            >
              {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Crear
            </button>
          </div>
          {config && (
            <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500">
              <span>UMA: ${config.uma_diario}/dia</span>
              <span>Prima RT: {config.prima_riesgo}%</span>
              <span>Tope: 25 UMA = ${(config.uma_diario * 25).toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Periods List */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
            </div>
          ) : periods.length === 0 ? (
            <div className="text-center py-16">
              <Shield className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600">No hay periodos IMSS para {selectedYear}</p>
              <p className="text-sm text-gray-400 mt-1">Crea un periodo mensual o bimestral para calcular cuotas patronales</p>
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
                        <p className="text-xs text-gray-500">
                          {period.period_type === 'mensual' ? 'EMA' : 'EBA'} | {period.start_date} al {period.end_date}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-xs text-gray-500">{period.total_employees} emp</span>
                      <span className="text-sm font-medium text-gray-900 w-28 text-right">{formatCurrency(period.total_amount)}</span>
                      {getStatusBadge(period.status)}
                      <div className="flex items-center space-x-1">
                        {(period.status === 'open' || period.status === 'calculated') && (
                          <button
                            onClick={() => handleCalculate(period.id)}
                            disabled={calculating === period.id}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-50"
                            title="Calcular cuotas"
                          >
                            {calculating === period.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                          </button>
                        )}
                        {period.status === 'calculated' && (
                          <>
                            <button
                              onClick={() => handleRegisterExpense(period.id)}
                              disabled={expenseRegistered.has(period.id)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg disabled:opacity-50"
                              title="Registrar como gasto"
                            >
                              <Receipt className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleClose(period.id)}
                              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg"
                              title="Cerrar periodo"
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                          </>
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
                        <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-rose-500" /></div>
                      ) : calculations.length === 0 ? (
                        <p className="text-sm text-gray-500 py-6 text-center">Sin calculos. Presione el boton de calculadora para ejecutar.</p>
                      ) : (
                        <div className="overflow-x-auto mt-3">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-gray-200 bg-gray-100">
                                <th className="px-2 py-2 text-left font-semibold text-gray-600">Empleado</th>
                                <th className="px-2 py-2 text-center font-semibold text-gray-600">Jornada</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">SDI</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">Dias Cot.</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">C. Fija</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">Excedente</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">Prest.</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">G. Med.</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">IV</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">RT</th>
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">Guard.</th>
                                {period.period_type === 'bimestral' && (
                                  <>
                                    <th className="px-2 py-2 text-right font-semibold text-gray-600">Retiro</th>
                                    <th className="px-2 py-2 text-right font-semibold text-gray-600">CEAV</th>
                                    <th className="px-2 py-2 text-right font-semibold text-gray-600">Infonavit</th>
                                  </>
                                )}
                                <th className="px-2 py-2 text-right font-semibold text-gray-600">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {calculations.map(r => (
                                <tr key={r.id} className="hover:bg-white">
                                  <td className="px-2 py-1.5 font-medium text-gray-900">{r.employee?.nombre || '—'}</td>
                                  <td className="px-2 py-1.5 text-center">
                                    {r.jornada_type === 'Completa' ? (
                                      <span className="text-gray-500">Completa</span>
                                    ) : (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700">
                                        {r.horas_jornada}h/{r.dias_semana}d
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-2 py-1.5 text-right text-gray-600">${r.sdi.toFixed(2)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-600">{r.dias_cotizados}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.cuota_fija)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.eym_excedente)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.eym_prestaciones)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.eym_gastos_medicos)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.iv)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.rt)}</td>
                                  <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.guarderia)}</td>
                                  {period.period_type === 'bimestral' && (
                                    <>
                                      <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.retiro)}</td>
                                      <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.ceav)}</td>
                                      <td className="px-2 py-1.5 text-right text-gray-700">{formatCurrency(r.infonavit)}</td>
                                    </>
                                  )}
                                  <td className="px-2 py-1.5 text-right font-semibold text-gray-900">{formatCurrency(r.total)}</td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-gray-300 font-semibold bg-gray-100">
                                <td className="px-2 py-2 text-gray-900">Total ({calculations.length})</td>
                                <td className="px-2 py-2"></td>
                                <td className="px-2 py-2"></td>
                                <td className="px-2 py-2"></td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.cuota_fija, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.eym_excedente, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.eym_prestaciones, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.eym_gastos_medicos, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.iv, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.rt, 0))}</td>
                                <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.guarderia, 0))}</td>
                                {period.period_type === 'bimestral' && (
                                  <>
                                    <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.retiro, 0))}</td>
                                    <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.ceav, 0))}</td>
                                    <td className="px-2 py-2 text-right">{formatCurrency(calculations.reduce((s, r) => s + r.infonavit, 0))}</td>
                                  </>
                                )}
                                <td className="px-2 py-2 text-right text-rose-700">{formatCurrency(calculations.reduce((s, r) => s + r.total, 0))}</td>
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
    </div>
  );
};

export default CalculoIMSS;
