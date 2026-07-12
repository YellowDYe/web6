import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, Users, FileText, Calendar, ArrowRight, Loader as Loader2, CircleAlert as AlertCircle, Clock, FileDown, Settings, Save, Shield } from 'lucide-react';
import { payrollService } from '../../services/payrollService';
import { payrollConfigService } from '../../services/payrollConfigService';
import { PayrollPeriod } from '../../types/payroll';

const Nomina: React.FC = () => {
  const navigate = useNavigate();
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [configReady, setConfigReady] = useState<boolean | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [configData, setConfigData] = useState({
    registro_patronal: '',
    rfc_patron: '',
    razon_social: '',
    entidad_federativa: '',
    clase_riesgo: 'Clase II',
    uma_diario: 113.14,
    salario_minimo_diario: 278.80,
    ceav_patron_porcentaje: 4.241,
    isn_porcentaje: 3.0,
    metodo_pago: 'PUE',
    cfdi_cc_email: 'yellowdyemx@gmail.com',
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [periodsData, isConfigured] = await Promise.all([
        payrollService.getPeriods(),
        payrollConfigService.isConfigured(),
      ]);
      setPeriods(periodsData.slice(0, 5));
      setConfigReady(isConfigured);

      const config = await payrollConfigService.getConfig();
      if (config) {
        setConfigData({
          registro_patronal: config.registro_patronal || '',
          rfc_patron: config.rfc_patron || '',
          razon_social: config.razon_social || '',
          entidad_federativa: config.entidad_federativa || '',
          clase_riesgo: config.clase_riesgo || 'Clase II',
          uma_diario: config.uma_diario || 113.14,
          salario_minimo_diario: config.salario_minimo_diario || 278.80,
          ceav_patron_porcentaje: config.ceav_patron_porcentaje || 4.241,
          isn_porcentaje: config.isn_porcentaje || 3.0,
          metodo_pago: config.metodo_pago || 'PUE',
          cfdi_cc_email: config.cfdi_cc_email || 'yellowdyemx@gmail.com',
        });
      }
    } catch (err) {
      console.error('Error loading payroll data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!configData.registro_patronal || !configData.rfc_patron) {
      setConfigError('Registro patronal y RFC son obligatorios');
      return;
    }
    try {
      setSavingConfig(true);
      setConfigError(null);
      await payrollConfigService.saveConfig(configData);
      setConfigReady(true);
      setShowConfig(false);
    } catch (err: any) {
      setConfigError(err.message);
    } finally {
      setSavingConfig(false);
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
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const modules = [
    { title: 'Empleados', description: 'Alta, baja y modificaciones. Generar TXT para IDSE', icon: Users, path: '/nomina/empleados', color: 'bg-emerald-100 text-emerald-600' },
    { title: 'Periodos', description: 'Crear quincenas, calcular y timbrar nomina', icon: Calendar, path: '/nomina/periodos', color: 'bg-blue-100 text-blue-600' },
    { title: 'Incidencias', description: 'Faltas, horas extra, incapacidades. Generar TXT IDSE', icon: Clock, path: '/nomina/incidencias', color: 'bg-amber-100 text-amber-600' },
    { title: 'Calculo IMSS', description: 'Cuotas patronales mensuales (EMA) y bimestrales (EBA)', icon: Shield, path: '/nomina/calculo-imss', color: 'bg-rose-100 text-rose-600' },
    { title: 'Historial CFDI', description: 'Consulta de recibos de nomina timbrados', icon: FileText, path: '/nomina/timbrado', color: 'bg-teal-100 text-teal-600' },
    { title: 'Emisiones IMSS', description: 'Cargar EMA/EBA y registrar linea de captura', icon: FileDown, path: '/nomina/emisiones', color: 'bg-cyan-100 text-cyan-600' },
  ];

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-emerald-100 p-3 rounded-xl">
                <Calculator className="w-7 h-7 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Nomina</h1>
                <p className="text-gray-600 mt-1">Gestion de nomina quincenal, CFDI y cuotas IMSS</p>
              </div>
            </div>
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Configuracion patronal"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* Config Warning */}
        {configReady === false && !showConfig && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-amber-800">Configuracion pendiente</p>
              <p className="text-sm text-amber-700 mt-1">
                Configura los datos patronales para iniciar.{' '}
                <button onClick={() => setShowConfig(true)} className="underline font-medium">Configurar ahora</button>
              </p>
            </div>
          </div>
        )}

        {/* Inline Config Panel */}
        {showConfig && (
          <div className="mb-6 bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuracion Patronal</h3>
            {configError && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{configError}</div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Registro Patronal *</label>
                <input
                  type="text"
                  value={configData.registro_patronal}
                  onChange={e => setConfigData(p => ({ ...p, registro_patronal: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="E1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RFC Patron *</label>
                <input
                  type="text"
                  value={configData.rfc_patron}
                  onChange={e => setConfigData(p => ({ ...p, rfc_patron: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="ABC123456XYZ"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Razon Social</label>
                <input
                  type="text"
                  value={configData.razon_social}
                  onChange={e => setConfigData(p => ({ ...p, razon_social: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Clase de Riesgo</label>
                <select
                  value={configData.clase_riesgo}
                  onChange={e => setConfigData(p => ({ ...p, clase_riesgo: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="Clase I">Clase I - 0.54355%</option>
                  <option value="Clase II">Clase II - 1.13065%</option>
                  <option value="Clase III">Clase III - 2.59840%</option>
                  <option value="Clase IV">Clase IV - 4.65325%</option>
                  <option value="Clase V">Clase V - 7.58875%</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">UMA Diario</label>
                <input
                  type="number"
                  step="0.01"
                  value={configData.uma_diario}
                  onChange={e => setConfigData(p => ({ ...p, uma_diario: parseFloat(e.target.value) || 0 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salario Minimo Diario</label>
                <input
                  type="number"
                  step="0.01"
                  value={configData.salario_minimo_diario}
                  onChange={e => setConfigData(p => ({ ...p, salario_minimo_diario: parseFloat(e.target.value) || 0 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CEAV Patron %</label>
                <input
                  type="number"
                  step="0.001"
                  value={configData.ceav_patron_porcentaje}
                  onChange={e => setConfigData(p => ({ ...p, ceav_patron_porcentaje: parseFloat(e.target.value) || 0 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  title="Tasa progresiva CEAV patron (Reforma 2020). 2026: 4.241% para salarios 1-4 UMA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Entidad Federativa</label>
                <select
                  value={configData.entidad_federativa}
                  onChange={e => {
                    const ef = e.target.value;
                    const isnMap: Record<string, number> = {
                      'Aguascalientes': 2.5, 'Baja California': 1.80, 'Baja California Sur': 2.5,
                      'Campeche': 2.0, 'Chiapas': 2.0, 'Chihuahua': 3.0, 'Ciudad de Mexico': 3.0,
                      'Coahuila': 2.0, 'Colima': 2.0, 'Durango': 2.0, 'Guanajuato': 3.0,
                      'Guerrero': 2.0, 'Hidalgo': 2.5, 'Jalisco': 2.0, 'Mexico': 3.0,
                      'Michoacan': 2.0, 'Morelos': 2.0, 'Nayarit': 2.0, 'Nuevo Leon': 3.0,
                      'Oaxaca': 3.0, 'Puebla': 3.0, 'Queretaro': 2.0, 'Quintana Roo': 3.0,
                      'San Luis Potosi': 2.5, 'Sinaloa': 2.4, 'Sonora': 2.0, 'Tabasco': 2.5,
                      'Tamaulipas': 3.0, 'Tlaxcala': 3.0, 'Veracruz': 3.0, 'Yucatan': 2.5,
                      'Zacatecas': 2.5,
                    };
                    setConfigData(p => ({ ...p, entidad_federativa: ef, isn_porcentaje: isnMap[ef] || 3.0 }));
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de Mexico','Coahuila','Colima','Durango','Guanajuato','Guerrero','Hidalgo','Jalisco','Mexico','Michoacan','Morelos','Nayarit','Nuevo Leon','Oaxaca','Puebla','Queretaro','Quintana Roo','San Luis Potosi','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatan','Zacatecas'].map(ef => (
                    <option key={ef} value={ef}>{ef}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ISN %</label>
                <input
                  type="number"
                  step="0.1"
                  value={configData.isn_porcentaje}
                  onChange={e => setConfigData(p => ({ ...p, isn_porcentaje: parseFloat(e.target.value) || 0 }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  title="Impuesto Sobre Nomina (varia por entidad federativa)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Metodo de Pago *</label>
                <select
                  value={configData.metodo_pago}
                  onChange={e => setConfigData(p => ({ ...p, metodo_pago: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="PUE">PUE - Pago en Una sola Exhibicion</option>
                  <option value="PPD">PPD - Pago en Parcialidades o Diferido</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email CC para recibos</label>
                <input
                  type="email"
                  value={configData.cfdi_cc_email}
                  onChange={e => setConfigData(p => ({ ...p, cfdi_cc_email: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="yellowdyemx@gmail.com"
                />
                <p className="text-xs text-gray-500 mt-0.5">Recibe copia de cada recibo enviado</p>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-5">
              <button onClick={() => setShowConfig(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cerrar
              </button>
              <button
                onClick={handleSaveConfig}
                disabled={savingConfig}
                className="inline-flex items-center px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg disabled:opacity-50"
              >
                <Save className="w-4 h-4 mr-2" />
                {savingConfig ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        )}

        {/* Modules Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {modules.map((mod) => (
            <button
              key={mod.path}
              onClick={() => navigate(mod.path)}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all duration-200 text-left group"
            >
              <div className="flex items-start justify-between">
                <div className={`p-2.5 rounded-lg ${mod.color}`}>
                  <mod.icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors mt-1" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mt-3">{mod.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{mod.description}</p>
            </button>
          ))}
        </div>

        {/* Recent Periods */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Periodos Recientes</h2>
            <button
              onClick={() => navigate('/nomina/periodos')}
              className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
            >
              Ver todos
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            </div>
          ) : periods.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">No hay periodos creados</p>
              <button
                onClick={() => navigate('/nomina/periodos')}
                className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Crear primer periodo
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {periods.map((period) => (
                <div
                  key={period.id}
                  className="px-5 py-3.5 hover:bg-gray-50 cursor-pointer transition-colors flex items-center justify-between"
                  onClick={() => navigate(`/nomina/periodos`)}
                >
                  <div className="flex items-center space-x-4">
                    <div className="text-sm">
                      <span className="font-semibold text-gray-900">
                        Periodo {period.period_number}/{period.period_year}
                      </span>
                      <span className="text-gray-500 ml-2">
                        ({period.total_employees} empleados)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-gray-700">
                      {formatCurrency(period.total_net)}
                    </span>
                    {getStatusBadge(period.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Nomina;
