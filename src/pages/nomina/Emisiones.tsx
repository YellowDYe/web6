import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Loader as Loader2, Plus, Trash2, CircleAlert as AlertCircle, CircleCheck as CheckCircle, CreditCard, SquareCheck as CheckSquare } from 'lucide-react';
import { emisionParserService, IMSSEmision } from '../../services/emisionParserService';
import { payrollConfigService } from '../../services/payrollConfigService';
import { supabase } from '../../config/supabase';
import InstructionPanel from '../../components/imss/InstructionPanel';
import FileUploadZone from '../../components/imss/FileUploadZone';

const Emisiones: React.FC = () => {
  const navigate = useNavigate();
  const [emisiones, setEmisiones] = useState<IMSSEmision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showLineaModal, setShowLineaModal] = useState<string | null>(null);
  const [showPagoModal, setShowPagoModal] = useState<string | null>(null);

  const [uploadTipo, setUploadTipo] = useState<'EMA' | 'EBA'>('EMA');
  const [uploadMes, setUploadMes] = useState(new Date().getMonth() + 1);
  const [uploadBimestre, setUploadBimestre] = useState(1);
  const [uploadAnio, setUploadAnio] = useState(new Date().getFullYear());
  const [fileContent, setFileContent] = useState<string | ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const [lineaCaptura, setLineaCaptura] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await emisionParserService.getEmisiones();
      setEmisiones(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!fileContent || !fileName) {
      setError('Seleccione un archivo');
      return;
    }
    try {
      setUploading(true);
      setError(null);
      const config = await payrollConfigService.getConfig();
      if (!config) throw new Error('Configure los datos patronales primero');
      await emisionParserService.uploadAndParse(
        fileContent,
        fileName,
        uploadTipo,
        uploadTipo === 'EMA' ? uploadMes : 0,
        uploadTipo === 'EBA' ? uploadBimestre : null,
        uploadAnio,
        config.registro_patronal
      );
      setShowUploadModal(false);
      setFileContent(null);
      setFileName(null);
      setSuccess('Emision cargada y procesada correctamente');
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar esta emision y todos sus registros?')) return;
    try {
      await emisionParserService.deleteEmision(id);
      setSuccess('Emision eliminada');
      await loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRegistrarLinea = async () => {
    if (!showLineaModal || !lineaCaptura || !fechaLimite) {
      setError('Complete la linea de captura y fecha limite');
      return;
    }
    try {
      setError(null);
      const emision = emisiones.find(e => e.id === showLineaModal);
      if (!emision) return;

      const { error: suaError } = await supabase
        .from('sua_archivos')
        .insert([{
          periodo_bimestre: emision.periodo_bimestre || Math.ceil((emision.periodo_mes || 1) / 2),
          periodo_anio: emision.periodo_anio,
          registro_patronal: emision.registro_patronal,
          archivo_contenido: '-',
          linea_captura: lineaCaptura,
          fecha_limite_pago: fechaLimite,
          total_general: parseFloat(montoTotal) || emision.total_general,
          total_imss: emision.total_cuotas_imss || 0,
          total_rcv: emision.total_rcv || 0,
          total_infonavit: emision.total_infonavit || 0,
          total_trabajadores: emision.total_trabajadores || 0,
          status: 'uploaded',
        }]);

      if (suaError) throw new Error(`Error al registrar: ${suaError.message}`);

      setShowLineaModal(null);
      setLineaCaptura('');
      setFechaLimite('');
      setMontoTotal('');
      setSuccess('Linea de captura registrada correctamente');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleMarcarPagado = async () => {
    if (!showPagoModal || !referenciaPago) {
      setError('Ingrese la referencia de pago');
      return;
    }
    try {
      setError(null);
      const emision = emisiones.find(e => e.id === showPagoModal);
      if (!emision) return;

      const { error: suaError } = await supabase
        .from('sua_archivos')
        .update({
          status: 'paid',
          pagado_at: new Date().toISOString(),
          referencia_pago: referenciaPago,
          updated_at: new Date().toISOString(),
        })
        .eq('periodo_anio', emision.periodo_anio)
        .eq('registro_patronal', emision.registro_patronal)
        .eq('status', 'uploaded');

      if (suaError) throw new Error(`Error: ${suaError.message}`);

      setShowPagoModal(null);
      setReferenciaPago('');
      setSuccess('Marcado como pagado');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      uploaded: 'bg-gray-100 text-gray-600',
      parsed: 'bg-blue-100 text-blue-700',
    };
    const labels: Record<string, string> = { uploaded: 'Subido', parsed: 'Procesado' };
    return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.uploaded}`}>{labels[status] || status}</span>;
  };

  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('/nomina')} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-cyan-100 p-3 rounded-xl">
              <FileText className="w-7 h-7 text-cyan-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Emisiones IMSS</h1>
              <p className="text-gray-600 mt-1">Carga de archivos EMA/EBA y registro de linea de captura SIPARE</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6">
        <InstructionPanel
          title="Flujo de trabajo"
          steps={[
            'Descargue el archivo EMA (mensual) o EBA (bimestral) del portal IDSE',
            'Suba el archivo Excel aqui para extraer los totales de cuotas',
            'Obtenga la linea de captura del portal SIPARE y registrela aqui',
            'Pague en el banco y marque la emision como pagada con la referencia',
          ]}
          notes={[
            'EMA = Emision Mensual Anticipada (cuotas IMSS del mes)',
            'EBA = Emision Bimestral Anticipada (RCV + Infonavit)',
            'La linea de captura se obtiene del portal SIPARE, no se genera aqui',
          ]}
        />

        {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2"><AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}
        {success && <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" /><p className="text-sm text-green-700">{success}</p></div>}

        <div className="flex justify-end">
          <button onClick={() => setShowUploadModal(true)} className="inline-flex items-center px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-medium rounded-lg text-sm transition-colors">
            <Plus className="w-4 h-4 mr-2" /> Cargar Emision
          </button>
        </div>

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={() => setShowUploadModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Cargar Archivo de Emision</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Emision</label>
                  <select value={uploadTipo} onChange={e => setUploadTipo(e.target.value as 'EMA' | 'EBA')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="EMA">EMA - Emision Mensual Anticipada</option>
                    <option value="EBA">EBA - Emision Bimestral Anticipada</option>
                  </select>
                </div>
                {uploadTipo === 'EMA' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mes</label>
                    <select value={uploadMes} onChange={e => setUploadMes(Number(e.target.value))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      {meses.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bimestre</label>
                    <select value={uploadBimestre} onChange={e => setUploadBimestre(Number(e.target.value))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      {[1,2,3,4,5,6].map(b => <option key={b} value={b}>Bimestre {b} (Meses {(b-1)*2+1}-{(b-1)*2+2})</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ano</label>
                  <input type="number" value={uploadAnio} onChange={e => setUploadAnio(parseInt(e.target.value))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <FileUploadZone
                  onFileLoaded={(content, name) => { setFileContent(content); setFileName(name); }}
                  acceptedExtensions={['.xls', '.xlsx', '.txt', '.csv']}
                  binaryExtensions={['.xls', '.xlsx']}
                  label="Arrastre el archivo de emision aqui"
                  description="Archivo Excel (.xls/.xlsx) descargado del IDSE"
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowUploadModal(false)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleUpload} disabled={uploading || !fileContent} className="px-4 py-2 text-sm bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-300 text-white rounded-lg">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Procesar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Linea de Captura Modal */}
        {showLineaModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={() => setShowLineaModal(null)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Registrar Linea de Captura</h3>
              <p className="text-sm text-gray-500 mb-4">Ingrese la linea de captura obtenida del portal SIPARE para esta emision.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Linea de Captura *</label>
                  <input type="text" value={lineaCaptura} onChange={e => setLineaCaptura(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono" placeholder="Ej: 12345678901234567890" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Limite de Pago *</label>
                  <input type="date" value={fechaLimite} onChange={e => setFechaLimite(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monto Total a Pagar</label>
                  <input type="number" step="0.01" value={montoTotal} onChange={e => setMontoTotal(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Dejar vacio para usar el total de la emision" />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowLineaModal(null)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleRegistrarLinea} className="px-4 py-2 text-sm bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg">Registrar</button>
              </div>
            </div>
          </div>
        )}

        {/* Marcar Pagado Modal */}
        {showPagoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={() => setShowPagoModal(null)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Marcar como Pagado</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Referencia de Pago *</label>
                <input type="text" value={referenciaPago} onChange={e => setReferenciaPago(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="No. de referencia bancaria" />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowPagoModal(null)} className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleMarcarPagado} className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg">Confirmar Pago</button>
              </div>
            </div>
          </div>
        )}

        {/* Emisiones Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-cyan-500" /></div>
          ) : emisiones.length === 0 ? (
            <div className="text-center py-12"><FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-600">No hay emisiones cargadas</p><p className="text-xs text-gray-400 mt-1">Descargue un archivo EMA o EBA del portal IDSE y cargelo aqui</p></div>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tipo</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Periodo</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Trabajadores</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Total Cuotas</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Estado</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acciones</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {emisiones.map(em => (
                  <tr key={em.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${em.tipo === 'EMA' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {em.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {em.tipo === 'EMA' ? `${meses[(em.periodo_mes || 1) - 1]} ${em.periodo_anio}` : `Bim ${em.periodo_bimestre} / ${em.periodo_anio}`}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">{em.total_trabajadores}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(em.total_general)}</td>
                    <td className="px-4 py-3 text-center">{getStatusBadge(em.status)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => setShowLineaModal(em.id)}
                          className="p-1 text-cyan-600 hover:bg-cyan-50 rounded"
                          title="Registrar linea de captura"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setShowPagoModal(em.id)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Marcar como pagado"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(em.id)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Eliminar">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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

export default Emisiones;
