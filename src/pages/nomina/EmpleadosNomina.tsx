import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Loader as Loader2, Pencil, CircleAlert as AlertCircle, CircleCheck as CheckCircle, X, Save, Search, UserPlus, FileDown } from 'lucide-react';
import { supabase } from '../../config/supabase';

interface EmployeeFullData {
  id: string;
  employee_id: string;
  nombre: string;
  rfc: string;
  curp: string;
  nss: string | null;
  email: string;
  codigo_postal: string;
  colonia: string;
  delegacion: string;
  estado: string;
  puesto: string;
  numero_empleado: number;
  departamento: string | null;
  tipo_contratacion: string;
  tipo_jornada: string;
  horas_jornada: number;
  dias_jornada_semana: number;
  tipo_contrato: string;
  periodicidad_pago: string;
  regimen_fiscal: string | null;
  regimen_contratacion_sat: string;
  tipo_regimen_sat: string;
  fecha_ingreso: string | null;
  fecha_antiguedad: string | null;
  salario_base_diario: number | null;
  sdi: number | null;
  factor_integracion: number;
  sueldo_bruto: number;
  banco: string;
  banco_codigo_sat: string | null;
  clabe_interbancaria: string;
  numero_cuenta: string | null;
  registro_patronal: string | null;
  riesgo_puesto: string;
  entidad_federativa: string | null;
  sindicalizado: boolean;
  is_active: boolean;
}

interface EmployeeFormData {
  nombre: string;
  rfc: string;
  curp: string;
  nss: string;
  email: string;
  codigo_postal: string;
  colonia: string;
  delegacion: string;
  estado: string;
  puesto: string;
  numero_empleado: number;
  departamento: string;
  tipo_contratacion: string;
  tipo_jornada: string;
  horas_jornada: number;
  dias_jornada_semana: number;
  tipo_contrato: string;
  periodicidad_pago: string;
  regimen_fiscal: string;
  regimen_contratacion_sat: string;
  tipo_regimen_sat: string;
  fecha_ingreso: string;
  fecha_antiguedad: string;
  salario_base_diario: number;
  sdi: number;
  factor_integracion: number;
  sueldo_bruto: number;
  banco: string;
  banco_codigo_sat: string;
  clabe_interbancaria: string;
  numero_cuenta: string;
  registro_patronal: string;
  riesgo_puesto: string;
  entidad_federativa: string;
  sindicalizado: boolean;
  is_active: boolean;
}

const emptyForm: EmployeeFormData = {
  nombre: '',
  rfc: '',
  curp: '',
  nss: '',
  email: '',
  codigo_postal: '',
  colonia: '',
  delegacion: '',
  estado: '',
  puesto: '',
  numero_empleado: 0,
  departamento: '',
  tipo_contratacion: 'Sueldos y Salarios',
  tipo_jornada: 'Diurna',
  horas_jornada: 8,
  dias_jornada_semana: 6,
  tipo_contrato: 'Indeterminado',
  periodicidad_pago: 'Mensual',
  regimen_fiscal: '',
  regimen_contratacion_sat: '02',
  tipo_regimen_sat: '02',
  fecha_ingreso: '',
  fecha_antiguedad: '',
  salario_base_diario: 0,
  sdi: 0,
  factor_integracion: 1.0493,
  sueldo_bruto: 0,
  banco: '',
  banco_codigo_sat: '',
  clabe_interbancaria: '',
  numero_cuenta: '',
  registro_patronal: '',
  riesgo_puesto: 'Clase II',
  entidad_federativa: '',
  sindicalizado: false,
  is_active: true,
};

const EmpleadosNomina: React.FC = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeFullData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<EmployeeFullData | null>(null);
  const [form, setForm] = useState<EmployeeFormData>(emptyForm);
  const [showIdseModal, setShowIdseModal] = useState(false);
  const [idseType, setIdseType] = useState<'alta' | 'baja' | 'modificacion'>('alta');
  const [selectedForIdse, setSelectedForIdse] = useState<string[]>([]);

  useEffect(() => { loadEmployees(); }, [showInactive]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      let query = supabase.from('employees').select('*').order('nombre');
      if (!showInactive) {
        query = query.eq('is_active', true);
      }
      const { data, error: fetchError } = await query;
      if (fetchError) throw fetchError;
      setEmployees((data || []) as EmployeeFullData[]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = async () => {
    const nextNum = await getNextEmployeeNumber();
    setEditingId(null);
    setForm({ ...emptyForm, numero_empleado: nextNum });
    setShowForm(true);
    setError(null);
  };

  const openEdit = (emp: EmployeeFullData) => {
    setEditingId(emp.id);
    setForm({
      nombre: emp.nombre || '',
      rfc: emp.rfc || '',
      curp: emp.curp || '',
      nss: emp.nss || '',
      email: emp.email || '',
      codigo_postal: emp.codigo_postal || '',
      colonia: emp.colonia || '',
      delegacion: emp.delegacion || '',
      estado: emp.estado || '',
      puesto: emp.puesto || '',
      numero_empleado: emp.numero_empleado || 0,
      departamento: emp.departamento || '',
      tipo_contratacion: emp.tipo_contratacion || 'Sueldos y Salarios',
      tipo_jornada: emp.tipo_jornada || 'Diurna',
      horas_jornada: emp.horas_jornada || 8,
      dias_jornada_semana: emp.dias_jornada_semana || 6,
      tipo_contrato: emp.tipo_contrato || 'Indeterminado',
      periodicidad_pago: emp.periodicidad_pago || 'Mensual',
      regimen_fiscal: emp.regimen_fiscal || '',
      regimen_contratacion_sat: emp.regimen_contratacion_sat || '02',
      tipo_regimen_sat: emp.tipo_regimen_sat || '02',
      fecha_ingreso: emp.fecha_ingreso || '',
      fecha_antiguedad: emp.fecha_antiguedad || '',
      salario_base_diario: emp.salario_base_diario || 0,
      sdi: emp.sdi || 0,
      factor_integracion: emp.factor_integracion || 1.0493,
      sueldo_bruto: emp.sueldo_bruto || 0,
      banco: emp.banco || '',
      banco_codigo_sat: emp.banco_codigo_sat || '',
      clabe_interbancaria: emp.clabe_interbancaria || '',
      numero_cuenta: emp.numero_cuenta || '',
      registro_patronal: emp.registro_patronal || '',
      riesgo_puesto: emp.riesgo_puesto || 'Clase II',
      entidad_federativa: emp.entidad_federativa || '',
      sindicalizado: emp.sindicalizado || false,
      is_active: emp.is_active,
    });
    setShowForm(true);
    setError(null);
  };

  const getNextEmployeeNumber = async (): Promise<number> => {
    const { data } = await supabase
      .from('employees')
      .select('numero_empleado')
      .order('numero_empleado', { ascending: false })
      .limit(1);
    return (data && data.length > 0) ? (data[0].numero_empleado || 0) + 1 : 1;
  };

  const generateEmployeeId = async (): Promise<string> => {
    const { data } = await supabase
      .from('employees')
      .select('employee_id');
    if (!data || data.length === 0) return 'EMP1';
    const nums = data
      .map(item => parseInt(item.employee_id.replace('EMP', '')))
      .filter(n => !isNaN(n));
    return `EMP${(nums.length > 0 ? Math.max(...nums) : 0) + 1}`;
  };

  const handleSave = async () => {
    if (!form.nombre.trim()) { setError('El nombre es requerido'); return; }
    if (!form.puesto.trim()) { setError('El puesto es requerido'); return; }

    try {
      setSaving(true);
      setError(null);

      const payload: Record<string, any> = {
        nombre: form.nombre,
        rfc: form.rfc.toUpperCase(),
        curp: form.curp.toUpperCase(),
        nss: form.nss || null,
        email: form.email,
        codigo_postal: form.codigo_postal,
        colonia: form.colonia,
        delegacion: form.delegacion,
        estado: form.estado,
        puesto: form.puesto,
        numero_empleado: form.numero_empleado,
        departamento: form.departamento || null,
        tipo_contratacion: form.tipo_contratacion,
        tipo_jornada: form.tipo_jornada,
        horas_jornada: form.tipo_jornada === 'Reducida' ? form.horas_jornada : 8,
        dias_jornada_semana: form.tipo_jornada === 'Reducida' ? form.dias_jornada_semana : 6,
        tipo_contrato: form.tipo_contrato,
        periodicidad_pago: form.periodicidad_pago,
        regimen_fiscal: form.regimen_fiscal || null,
        regimen_contratacion_sat: form.regimen_contratacion_sat,
        tipo_regimen_sat: form.tipo_regimen_sat,
        fecha_ingreso: form.fecha_ingreso || null,
        fecha_antiguedad: form.fecha_antiguedad || null,
        salario_base_diario: form.salario_base_diario || null,
        sdi: form.sdi || null,
        factor_integracion: form.factor_integracion,
        sueldo_bruto: form.sueldo_bruto || 0,
        banco: form.banco,
        banco_codigo_sat: form.banco_codigo_sat || null,
        clabe_interbancaria: form.clabe_interbancaria,
        numero_cuenta: form.numero_cuenta || null,
        registro_patronal: form.registro_patronal || null,
        riesgo_puesto: form.riesgo_puesto,
        entidad_federativa: form.entidad_federativa || null,
        sindicalizado: form.sindicalizado,
        is_active: form.is_active,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from('employees')
          .update(payload)
          .eq('id', editingId);
        if (updateError) throw updateError;
        setSuccess('Empleado actualizado');
      } else {
        const employee_id = await generateEmployeeId();
        payload.employee_id = employee_id;
        const { error: insertError } = await supabase
          .from('employees')
          .insert([payload]);
        if (insertError) throw insertError;
        setSuccess('Empleado creado');
      }

      setShowForm(false);
      await loadEmployees();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const recalculateSDI = (salarioBase: number, factor: number) => {
    setForm(prev => ({
      ...prev,
      salario_base_diario: salarioBase,
      factor_integracion: factor,
      sdi: Math.round(salarioBase * factor * 100) / 100,
    }));
  };

  const handleToggleActive = async (emp: EmployeeFullData) => {
    try {
      setSaving(true);
      const newStatus = !emp.is_active;
      const { error: updateError } = await supabase
        .from('employees')
        .update({ is_active: newStatus })
        .eq('id', emp.id);
      if (updateError) throw updateError;
      setDeactivateTarget(null);
      setSuccess(newStatus ? 'Empleado reactivado' : 'Empleado desactivado');
      await loadEmployees();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredEmployees = employees.filter(emp =>
    emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (emp.nss || '').includes(searchTerm) ||
    emp.employee_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.rfc.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (amount: number | null) =>
    amount != null ? new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount) : '—';

  const getCompleteness = (emp: EmployeeFullData) => {
    let filled = 0;
    if (emp.nss) filled++;
    if (emp.fecha_ingreso) filled++;
    if (emp.sdi) filled++;
    if (emp.registro_patronal) filled++;
    return filled;
  };

  const generateIDSEFile = () => {
    const selected = employees.filter(e => selectedForIdse.includes(e.id));
    if (selected.length === 0) {
      setError('Seleccione al menos un empleado');
      return;
    }

    const lines: string[] = [];
    const today = new Date();
    const dateStr = `${today.getDate().toString().padStart(2, '0')}${(today.getMonth() + 1).toString().padStart(2, '0')}${today.getFullYear()}`;

    for (const emp of selected) {
      if (!emp.nss || emp.nss.trim().length < 10) continue;
      const nss = (emp.nss || '').padEnd(11, ' ');
      const sdiCents = Math.round((emp.sdi || 0) * 100).toString().padStart(7, '0');
      const nombre = (emp.nombre || '').substring(0, 50).padEnd(50, ' ');
      const curp = (emp.curp || '').padEnd(18, ' ');

      if (idseType === 'alta') {
        const tipoTrab = '1';
        const tipoSal = '0';
        const jornada = emp.tipo_jornada === 'Reducida' ? '4' : '0';
        lines.push(`08${nss}${sdiCents}${nombre}${curp}${dateStr}${tipoTrab}${tipoSal}${jornada}`);
      } else if (idseType === 'baja') {
        const causal = '2';
        lines.push(`02${nss}${nombre}${dateStr}${causal}`);
      } else {
        lines.push(`07${nss}${sdiCents}${nombre}${dateStr}`);
      }
    }

    if (lines.length === 0) {
      setError('Ningun empleado seleccionado tiene NSS valido');
      return;
    }

    const content = lines.join('\r\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const typeLabel = idseType === 'alta' ? 'ALTAS' : idseType === 'baja' ? 'BAJAS' : 'MODSAL';
    link.href = url;
    link.download = `IDSE_${typeLabel}_${dateStr}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setShowIdseModal(false);
    setSelectedForIdse([]);
    setSuccess(`Archivo IDSE generado con ${lines.length} registro(s)`);
    setTimeout(() => setSuccess(null), 4000);
  };

  const toggleIdseSelection = (id: string) => {
    setSelectedForIdse(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div className="bg-emerald-100 p-3 rounded-xl">
                <Users className="w-7 h-7 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Empleados</h1>
                <p className="text-gray-600 mt-1">Alta, edicion y configuracion de empleados para nomina</p>
              </div>
            </div>
            <button onClick={openCreate}
              className="inline-flex items-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm">
              <UserPlus className="w-4 h-4 mr-2" />
              Nuevo Empleado
            </button>
            <button onClick={() => { setShowIdseModal(true); setSelectedForIdse([]); }}
              className="inline-flex items-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm ml-2">
              <FileDown className="w-4 h-4 mr-2" />
              Generar TXT IDSE
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && !showForm && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start space-x-2">
            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-green-700">{success}</p>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, NSS, RFC o ID..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <label className="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={e => setShowInactive(e.target.checked)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <span>Mostrar inactivos</span>
            </label>
          </div>
          <p className="text-sm text-gray-500 ml-4">{filteredEmployees.length} empleado(s)</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">No se encontraron empleados</p>
              <button onClick={openCreate} className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 font-medium">
                Agregar primer empleado
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Empleado</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">NSS</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Contratacion</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">SBC Diario</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">SDI</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Fecha Ingreso</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Datos</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Activo</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Editar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEmployees.map(emp => {
                    const completeness = getCompleteness(emp);
                    return (
                      <tr key={emp.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{emp.nombre}</div>
                          <div className="text-xs text-gray-500">{emp.employee_id} - {emp.puesto}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 font-mono text-xs">{emp.nss || <span className="text-red-400">Sin NSS</span>}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
                            {emp.tipo_contratacion || 'Sin definir'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">{formatCurrency(emp.salario_base_diario)}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(emp.sdi)}</td>
                        <td className="px-4 py-3 text-center text-gray-600 text-xs">{emp.fecha_ingreso || '—'}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            completeness >= 4 ? 'bg-green-100 text-green-700' :
                            completeness >= 2 ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {completeness}/4
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => emp.is_active ? setDeactivateTarget(emp) : handleToggleActive(emp)}
                            className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1"
                            style={{ backgroundColor: emp.is_active ? '#10b981' : '#d1d5db' }}
                            title={emp.is_active ? 'Desactivar' : 'Reactivar'}>
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                                emp.is_active ? 'translate-x-[18px]' : 'translate-x-[3px]'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => openEdit(emp)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Editar">
                            <Pencil className="w-4 h-4" />
                          </button>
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

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {editingId ? 'Editar Empleado' : 'Nuevo Empleado'}
                </h3>
                <p className="text-sm text-gray-600">
                  {editingId ? 'Actualizar datos del empleado' : 'Completar todos los datos para nomina, IMSS y CFDI'}
                </p>
              </div>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {error && showForm && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="space-y-6">
              {/* Personal */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Datos Personales</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 lg:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Nombre Completo *</label>
                    <input type="text" value={form.nombre}
                      onChange={e => setForm(prev => ({ ...prev, nombre: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="Nombre completo del empleado" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
                    <input type="email" value={form.email}
                      onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="empleado@empresa.com" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">RFC</label>
                    <input type="text" value={form.rfc} maxLength={13}
                      onChange={e => setForm(prev => ({ ...prev, rfc: e.target.value.toUpperCase() }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                      placeholder="ABCD123456EFG" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">CURP</label>
                    <input type="text" value={form.curp} maxLength={18}
                      onChange={e => setForm(prev => ({ ...prev, curp: e.target.value.toUpperCase() }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                      placeholder="ABCD123456HEFGHI01" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">NSS (Num. Seguro Social)</label>
                    <input type="text" value={form.nss} maxLength={11}
                      onChange={e => setForm(prev => ({ ...prev, nss: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                      placeholder="12345678901" />
                  </div>
                </div>
              </div>

              {/* Domicilio */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Domicilio</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Codigo Postal</label>
                    <input type="text" value={form.codigo_postal} maxLength={5}
                      onChange={e => setForm(prev => ({ ...prev, codigo_postal: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="12345" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Colonia</label>
                    <input type="text" value={form.colonia}
                      onChange={e => setForm(prev => ({ ...prev, colonia: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Delegacion / Municipio</label>
                    <input type="text" value={form.delegacion}
                      onChange={e => setForm(prev => ({ ...prev, delegacion: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Estado</label>
                    <input type="text" value={form.estado}
                      onChange={e => setForm(prev => ({ ...prev, estado: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                </div>
              </div>

              {/* Laboral */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Datos Laborales</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Puesto *</label>
                    <input type="text" value={form.puesto}
                      onChange={e => setForm(prev => ({ ...prev, puesto: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="Ej: Cocinero, Gerente, Repartidor" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Num. Empleado</label>
                    <input type="number" value={form.numero_empleado} min={1}
                      onChange={e => setForm(prev => ({ ...prev, numero_empleado: parseInt(e.target.value) || 0 }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Departamento</label>
                    <input type="text" value={form.departamento}
                      onChange={e => setForm(prev => ({ ...prev, departamento: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="Ej: Cocina, Admin, Entregas" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Fecha de Ingreso</label>
                    <input type="date" value={form.fecha_ingreso}
                      onChange={e => setForm(prev => ({ ...prev, fecha_ingreso: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Fecha Antiguedad</label>
                    <input type="date" value={form.fecha_antiguedad}
                      onChange={e => setForm(prev => ({ ...prev, fecha_antiguedad: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div className="flex items-center pt-5">
                    <input type="checkbox" id="is_active_emp" checked={form.is_active}
                      onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500" />
                    <label htmlFor="is_active_emp" className="ml-2 text-sm text-gray-700">Empleado activo</label>
                  </div>
                </div>
              </div>

              {/* Contratacion y Regimen */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Contratacion y Regimen SAT</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Tipo Contratacion</label>
                    <select value={form.tipo_contratacion}
                      onChange={e => setForm(prev => ({ ...prev, tipo_contratacion: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Sueldos y Salarios">Sueldos y Salarios</option>
                      <option value="Asimilados a Salarios">Asimilados a Salarios</option>
                      <option value="Honorarios">Honorarios</option>
                      <option value="Comisionista">Comisionista</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Tipo Jornada</label>
                    <select value={form.tipo_jornada}
                      onChange={e => {
                        const val = e.target.value;
                        setForm(prev => ({
                          ...prev,
                          tipo_jornada: val,
                          horas_jornada: val === 'Reducida' ? prev.horas_jornada : 8,
                          dias_jornada_semana: val === 'Reducida' ? prev.dias_jornada_semana : 6,
                        }));
                      }}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Diurna">Diurna</option>
                      <option value="Nocturna">Nocturna</option>
                      <option value="Mixta">Mixta</option>
                      <option value="Reducida">Reducida</option>
                    </select>
                  </div>
                  {form.tipo_jornada === 'Reducida' && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Horas por Dia</label>
                        <input type="number" min={1} max={8} step={1}
                          value={form.horas_jornada}
                          onChange={e => setForm(prev => ({ ...prev, horas_jornada: parseInt(e.target.value) || 1 }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                        <p className="text-[10px] text-gray-400 mt-0.5">Jornada completa = 8 hrs</p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Dias por Semana</label>
                        <input type="number" min={1} max={6} step={1}
                          value={form.dias_jornada_semana}
                          onChange={e => setForm(prev => ({ ...prev, dias_jornada_semana: parseInt(e.target.value) || 1 }))}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                        <p className="text-[10px] text-gray-400 mt-0.5">Jornada completa = 6 dias</p>
                      </div>
                      <div className="flex items-end pb-2">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 w-full">
                          <p className="text-xs font-medium text-blue-700">
                            Proporcion: {Math.round((form.horas_jornada / 8) * (form.dias_jornada_semana / 6) * 100)}%
                          </p>
                          <p className="text-[10px] text-blue-500 mt-0.5">
                            {form.horas_jornada}h x {form.dias_jornada_semana}d = {form.horas_jornada * form.dias_jornada_semana}h/sem (de 48h)
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Tipo Contrato</label>
                    <select value={form.tipo_contrato}
                      onChange={e => setForm(prev => ({ ...prev, tipo_contrato: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Indeterminado">Indeterminado</option>
                      <option value="Determinado">Determinado</option>
                      <option value="Eventual">Eventual</option>
                      <option value="Temporal">Temporal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Periodicidad de Pago</label>
                    <select value={form.periodicidad_pago}
                      onChange={e => setForm(prev => ({ ...prev, periodicidad_pago: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Semanal">Semanal</option>
                      <option value="Decenal">Decenal</option>
                      <option value="Quincenal">Quincenal</option>
                      <option value="Mensual">Mensual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Regimen Contratacion SAT</label>
                    <select value={form.regimen_contratacion_sat}
                      onChange={e => setForm(prev => ({ ...prev, regimen_contratacion_sat: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="02">02 - Sueldos</option>
                      <option value="03">03 - Jubilados</option>
                      <option value="04">04 - Pensionados</option>
                      <option value="05">05 - Asimilados Miembros Soc. Cooperativas</option>
                      <option value="09">09 - Asimilados Honorarios</option>
                      <option value="10">10 - Asimilados Acciones</option>
                      <option value="99">99 - Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Regimen Fiscal</label>
                    <select value={form.regimen_fiscal}
                      onChange={e => setForm(prev => ({ ...prev, regimen_fiscal: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="">Seleccionar...</option>
                      <option value="605">605 - Sueldos y Salarios</option>
                      <option value="612">612 - Personas Fisicas Act. Empresariales</option>
                      <option value="621">621 - Incorporacion Fiscal</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* IMSS */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">IMSS y Riesgo</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Registro Patronal</label>
                    <input type="text" value={form.registro_patronal}
                      onChange={e => setForm(prev => ({ ...prev, registro_patronal: e.target.value.toUpperCase() }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="Y1234567890" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Riesgo de Puesto</label>
                    <select value={form.riesgo_puesto}
                      onChange={e => setForm(prev => ({ ...prev, riesgo_puesto: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="Clase I">Clase I - Riesgo minimo</option>
                      <option value="Clase II">Clase II - Riesgo bajo</option>
                      <option value="Clase III">Clase III - Riesgo medio</option>
                      <option value="Clase IV">Clase IV - Riesgo alto</option>
                      <option value="Clase V">Clase V - Riesgo maximo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Entidad Federativa</label>
                    <select value={form.entidad_federativa}
                      onChange={e => setForm(prev => ({ ...prev, entidad_federativa: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500">
                      <option value="">Seleccionar estado...</option>
                      <option value="AGU">AGU - Aguascalientes</option>
                      <option value="BCN">BCN - Baja California</option>
                      <option value="BCS">BCS - Baja California Sur</option>
                      <option value="CAM">CAM - Campeche</option>
                      <option value="CHP">CHP - Chiapas</option>
                      <option value="CHH">CHH - Chihuahua</option>
                      <option value="CMX">CMX - Ciudad de Mexico</option>
                      <option value="COA">COA - Coahuila</option>
                      <option value="COL">COL - Colima</option>
                      <option value="DUR">DUR - Durango</option>
                      <option value="GUA">GUA - Guanajuato</option>
                      <option value="GRO">GRO - Guerrero</option>
                      <option value="HID">HID - Hidalgo</option>
                      <option value="JAL">JAL - Jalisco</option>
                      <option value="MEX">MEX - Estado de Mexico</option>
                      <option value="MIC">MIC - Michoacan</option>
                      <option value="MOR">MOR - Morelos</option>
                      <option value="NAY">NAY - Nayarit</option>
                      <option value="NLE">NLE - Nuevo Leon</option>
                      <option value="OAX">OAX - Oaxaca</option>
                      <option value="PUE">PUE - Puebla</option>
                      <option value="QUE">QUE - Queretaro</option>
                      <option value="ROO">ROO - Quintana Roo</option>
                      <option value="SLP">SLP - San Luis Potosi</option>
                      <option value="SIN">SIN - Sinaloa</option>
                      <option value="SON">SON - Sonora</option>
                      <option value="TAB">TAB - Tabasco</option>
                      <option value="TAM">TAM - Tamaulipas</option>
                      <option value="TLA">TLA - Tlaxcala</option>
                      <option value="VER">VER - Veracruz</option>
                      <option value="YUC">YUC - Yucatan</option>
                      <option value="ZAC">ZAC - Zacatecas</option>
                    </select>
                  </div>
                  <div className="flex items-center pt-5">
                    <input type="checkbox" id="sindicalizado_form" checked={form.sindicalizado}
                      onChange={e => setForm(prev => ({ ...prev, sindicalizado: e.target.checked }))}
                      className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500" />
                    <label htmlFor="sindicalizado_form" className="ml-2 text-sm text-gray-700">Sindicalizado</label>
                  </div>
                </div>
              </div>

              {/* Salario */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Salario e Integracion</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Sueldo Bruto Mensual</label>
                    <input type="number" step="0.01" value={form.sueldo_bruto}
                      onChange={e => setForm(prev => ({ ...prev, sueldo_bruto: parseFloat(e.target.value) || 0 }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Salario Base Cotizacion (diario)</label>
                    <input type="number" step="0.01" value={form.salario_base_diario}
                      onChange={e => recalculateSDI(parseFloat(e.target.value) || 0, form.factor_integracion)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Factor Integracion</label>
                    <input type="number" step="0.0001" value={form.factor_integracion}
                      onChange={e => recalculateSDI(form.salario_base_diario, parseFloat(e.target.value) || 1)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">SDI (Calculado)</label>
                    <input type="number" step="0.01" value={form.sdi} readOnly
                      className="w-full border border-gray-200 bg-emerald-50 rounded-lg px-3 py-2 text-sm font-medium text-emerald-700" />
                    <p className="text-xs text-gray-500 mt-1">SBC x Factor = SDI</p>
                  </div>
                </div>
              </div>

              {/* Bancario */}
              <div>
                <h4 className="text-sm font-semibold text-gray-800 mb-3 border-b border-gray-100 pb-2">Datos Bancarios</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Banco</label>
                    <input type="text" value={form.banco}
                      onChange={e => setForm(prev => ({ ...prev, banco: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="BBVA, Santander, etc." />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Codigo Banco SAT (3 dig)</label>
                    <input type="text" value={form.banco_codigo_sat} maxLength={3}
                      onChange={e => setForm(prev => ({ ...prev, banco_codigo_sat: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
                      placeholder="002" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">CLABE Interbancaria</label>
                    <input type="text" value={form.clabe_interbancaria} maxLength={18}
                      onChange={e => setForm(prev => ({ ...prev, clabe_interbancaria: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                      placeholder="18 digitos" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Numero de Cuenta</label>
                    <input type="text" value={form.numero_cuenta}
                      onChange={e => setForm(prev => ({ ...prev, numero_cuenta: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-8 pt-4 border-t border-gray-200">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
              <button onClick={handleSave} disabled={saving}
                className="inline-flex items-center px-5 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition-colors">
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                {editingId ? 'Actualizar' : 'Crear Empleado'}
              </button>
            </div>
          </div>
        </div>
      )}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setDeactivateTarget(null)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Desactivar Empleado</h3>
            <p className="text-sm text-gray-600 mb-6">
              <span className="font-medium">{deactivateTarget.nombre}</span> dejara de aparecer en nomina y reportes. Podras reactivarlo en cualquier momento.
            </p>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setDeactivateTarget(null)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
              <button onClick={() => handleToggleActive(deactivateTarget)} disabled={saving}
                className="inline-flex items-center px-4 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition-colors">
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Desactivar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* IDSE TXT Generation Modal */}
      {showIdseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowIdseModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Generar Archivo TXT para IDSE</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Movimiento</label>
              <select value={idseType} onChange={e => setIdseType(e.target.value as any)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                <option value="alta">Alta (registro de nuevos empleados)</option>
                <option value="baja">Baja (desvinculacion)</option>
                <option value="modificacion">Modificacion de Salario</option>
              </select>
            </div>
            <p className="text-sm text-gray-500 mb-3">Seleccione los empleados a incluir en el archivo:</p>
            <div className="border border-gray-200 rounded-lg overflow-hidden mb-4 max-h-60 overflow-y-auto">
              {employees.filter(e => e.is_active && e.nss).map(emp => (
                <label key={emp.id} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0">
                  <input
                    type="checkbox"
                    checked={selectedForIdse.includes(emp.id)}
                    onChange={() => toggleIdseSelection(emp.id)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded mr-3"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{emp.nombre}</p>
                    <p className="text-xs text-gray-500">NSS: {emp.nss} | SDI: ${emp.sdi?.toFixed(2) || '0.00'}</p>
                  </div>
                </label>
              ))}
              {employees.filter(e => e.is_active && e.nss).length === 0 && (
                <p className="text-sm text-gray-400 p-4 text-center">No hay empleados activos con NSS registrado</p>
              )}
            </div>
            <p className="text-xs text-gray-400 mb-4">{selectedForIdse.length} empleado(s) seleccionado(s)</p>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowIdseModal(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={generateIDSEFile} disabled={selectedForIdse.length === 0} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-medium rounded-lg">
                <FileDown className="w-4 h-4 inline mr-2" />Descargar TXT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmpleadosNomina;