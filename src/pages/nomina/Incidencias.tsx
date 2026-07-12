import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Loader as Loader2, Plus, Trash2, CircleAlert as AlertCircle, FileDown } from 'lucide-react';
import { payrollService } from '../../services/payrollService';
import { PayrollIncidence, PayrollPeriod } from '../../types/payroll';
import { supabase } from '../../config/supabase';

const Incidencias: React.FC = () => {
  const navigate = useNavigate();
  const [incidences, setIncidences] = useState<PayrollIncidence[]>([]);
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');

  const [form, setForm] = useState({
    employee_id: '',
    period_id: '',
    tipo: 'falta' as string,
    fecha_inicio: new Date().toISOString().split('T')[0],
    fecha_fin: '',
    dias: 1,
    horas: 0,
    descripcion: '',
  });

  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (selectedPeriodId) loadIncidences(); }, [selectedPeriodId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [periodsData, empData] = await Promise.all([
        payrollService.getPeriods(),
        supabase.from('employees').select('id, nombre, employee_id').eq('is_active', true),
      ]);
      setPeriods(periodsData.filter(p => p.status === 'open' || p.status === 'calculated'));
      setEmployees(empData.data || []);
      if (periodsData.length > 0) {
        const openPeriod = periodsData.find(p => p.status === 'open') || periodsData[0];
        setSelectedPeriodId(openPeriod.id);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadIncidences = async () => {
    try {
      const data = await payrollService.getIncidencesForPeriod(selectedPeriodId);
      setIncidences(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreate = async () => {
    try {
      setError(null);
      await payrollService.createIncidence({
        ...form,
        period_id: selectedPeriodId,
        horas: form.horas || null,
        fecha_fin: form.fecha_fin || null,
        descripcion: form.descripcion || null,
      } as any);
      setShowForm(false);
      setForm({ employee_id: '', period_id: '', tipo: 'falta', fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '', dias: 1, horas: 0, descripcion: '' });
      await loadIncidences();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await payrollService.deleteIncidence(id);
      await loadIncidences();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const generateIDSEIncidencias = async () => {
    if (incidences.length === 0) return;

    const incapacidadTypes: Record<string, string> = {
      incapacidad_general: '1',
      incapacidad_riesgo_trabajo: '2',
      incapacidad_maternidad: '3',
    };

    const incapIncidences = incidences.filter(inc => incapacidadTypes[inc.tipo]);
    if (incapIncidences.length === 0) {
      setError('No hay incapacidades para generar el TXT. Solo aplica para incapacidades (general, riesgo de trabajo, maternidad).');
      return;
    }

    const { data: empDetails } = await supabase
      .from('employees')
      .select('id, nss, nombre')
      .in('id', incapIncidences.map(i => i.employee_id));

    const empMap = new Map((empDetails || []).map(e => [e.id, e]));

    const lines: string[] = [];
    for (const inc of incapIncidences) {
      const emp = empMap.get(inc.employee_id);
      if (!emp || !emp.nss) continue;

      const nss = emp.nss.replace(/[^0-9]/g, '').padEnd(11, ' ').substring(0, 11);
      const tipoIncap = incapacidadTypes[inc.tipo] || '1';
      const fechaInicio = inc.fecha_inicio.replace(/-/g, '').substring(2); // DDMMAA format
      const formattedDate = fechaInicio.substring(6, 8) + fechaInicio.substring(4, 6) + fechaInicio.substring(0, 4);
      const days = String(inc.dias).padStart(2, '0');
      const folio = ''.padEnd(8, ' ');

      lines.push(`${nss}${tipoIncap}${formattedDate}${days}${folio}`);
    }

    if (lines.length === 0) {
      setError('Ningun empleado seleccionado tiene NSS registrado.');
      return;
    }

    const content = lines.join('\r\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}${String(today.getMonth() + 1).padStart(2, '0')}${today.getFullYear()}`;
    a.href = url;
    a.download = `IDSE_INCAPACIDADES_${dateStr}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const incidenceTypes = [
    { value: 'falta', label: 'Falta' },
    { value: 'incapacidad_general', label: 'Incapacidad - Enfermedad General' },
    { value: 'incapacidad_riesgo_trabajo', label: 'Incapacidad - Riesgo de Trabajo' },
    { value: 'incapacidad_maternidad', label: 'Incapacidad - Maternidad' },
    { value: 'vacaciones', label: 'Vacaciones' },
    { value: 'horas_extra', label: 'Horas Extra' },
    { value: 'prima_dominical', label: 'Prima Dominical' },
    { value: 'permiso_con_goce', label: 'Permiso con Goce' },
    { value: 'permiso_sin_goce', label: 'Permiso sin Goce' },
    { value: 'suspension', label: 'Suspension' },
  ];

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-amber-100 p-3 rounded-xl">
              <Clock className="w-7 h-7 text-amber-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Incidencias</h1>
              <p className="text-gray-600 mt-1">Faltas, horas extra, incapacidades y vacaciones</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2"><AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}

        <div className="flex items-center justify-between mb-6">
          <select
            value={selectedPeriodId}
            onChange={e => setSelectedPeriodId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500"
          >
            {periods.map(p => (
              <option key={p.id} value={p.id}>Periodo {p.period_number}/{p.period_year}</option>
            ))}
          </select>
          <div className="flex items-center space-x-3">
            <button
              onClick={generateIDSEIncidencias}
              disabled={incidences.length === 0}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium rounded-lg text-sm transition-colors"
            >
              <FileDown className="w-4 h-4 mr-2" /> TXT IDSE
            </button>
            <button onClick={() => setShowForm(true)} className="inline-flex items-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg text-sm transition-colors">
              <Plus className="w-4 h-4 mr-2" /> Nueva Incidencia
            </button>
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={() => setShowForm(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Nueva Incidencia</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Empleado</label>
                  <select value={form.employee_id} onChange={e => setForm(prev => ({ ...prev, employee_id: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Seleccionar...</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm(prev => ({ ...prev, tipo: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    {incidenceTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                    <input type="date" value={form.fecha_inicio} onChange={e => setForm(prev => ({ ...prev, fecha_inicio: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin</label>
                    <input type="date" value={form.fecha_fin} onChange={e => setForm(prev => ({ ...prev, fecha_fin: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dias</label>
                    <input type="number" value={form.dias} onChange={e => setForm(prev => ({ ...prev, dias: parseInt(e.target.value) || 1 }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  {form.tipo === 'horas_extra' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Horas</label>
                      <input type="number" step="0.5" value={form.horas} onChange={e => setForm(prev => ({ ...prev, horas: parseFloat(e.target.value) || 0 }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descripcion</label>
                  <input type="text" value={form.descripcion} onChange={e => setForm(prev => ({ ...prev, descripcion: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Opcional" />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleCreate} disabled={!form.employee_id} className="px-4 py-2 text-sm bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white rounded-lg">Crear</button>
              </div>
            </div>
          </div>
        )}

        {/* Incidences Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-amber-500" /></div>
          ) : incidences.length === 0 ? (
            <div className="text-center py-12"><Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-600">No hay incidencias para este periodo</p></div>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Empleado</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tipo</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Fecha</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Dias</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Horas</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nota</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acc.</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {incidences.map(inc => (
                  <tr key={inc.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{(inc as any).employee?.nombre || inc.employee_id}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700">{incidenceTypes.find(t => t.value === inc.tipo)?.label || inc.tipo}</span></td>
                    <td className="px-4 py-3 text-center text-gray-600">{inc.fecha_inicio}</td>
                    <td className="px-4 py-3 text-center text-gray-700 font-medium">{inc.dias}</td>
                    <td className="px-4 py-3 text-center text-gray-600">{inc.horas || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{inc.descripcion || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleDelete(inc.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Incidencias;
