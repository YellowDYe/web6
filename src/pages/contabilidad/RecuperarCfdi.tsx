import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CloudDownload, Search, RefreshCw, Download, ListFilter as Filter, CircleCheck as CheckCircle, CircleAlert as AlertCircle, Clock, Loader as Loader2, FileText, TriangleAlert as AlertTriangle, ChevronLeft, ChevronRight, X, Archive, Plus } from 'lucide-react';
import { satDescargaService, SatDownloadRequest, SatCfdi } from '../../services/satDescargaService';
import CfdiExpenseModal from '../../components/cfdi/CfdiExpenseModal';
import CfdiExcelReport from '../../components/cfdi/CfdiExcelReport';

const RecuperarCfdi: React.FC = () => {
  const navigate = useNavigate();
  const [configStatus, setConfigStatus] = useState<{ configured: boolean } | null>(null);
  const [loading, setLoading] = useState(true);

  // Query form
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [downloadType, setDownloadType] = useState<'emitidos' | 'recibidos'>('recibidos');
  const [requestType] = useState<'xml'>('xml');
  const [documentStatus, setDocumentStatus] = useState<'active' | 'cancelled' | 'undefined'>('active');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Download requests
  const [requests, setRequests] = useState<SatDownloadRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // CFDI results
  const [cfdis, setCfdis] = useState<SatCfdi[]>([]);
  const [cfdiCount, setCfdiCount] = useState(0);
  const [cfdiPage, setCfdiPage] = useState(0);
  const [cfdiLoading, setCfdiLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [viewingDownloadType, setViewingDownloadType] = useState<'emitidos' | 'recibidos'>('recibidos');

  // Filters
  const [filterRfc, setFilterRfc] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Expense modal
  const [expenseModalCfdi, setExpenseModalCfdi] = useState<SatCfdi | null>(null);
  const [backfilling, setBackfilling] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [status] = await Promise.all([
        satDescargaService.getConfigStatus(),
        loadRequests(),
      ]);
      setConfigStatus(status);
    } catch (err) {
      console.error('Error loading initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadRequests = async () => {
    try {
      setRequestsLoading(true);
      const data = await satDescargaService.getDownloadRequests();
      setRequests(data);
    } catch (err) {
      console.error('Error loading requests:', err);
    } finally {
      setRequestsLoading(false);
    }
  };

  const loadCfdis = useCallback(async (requestId?: string) => {
    try {
      setCfdiLoading(true);
      const filters: Record<string, unknown> = {
        page: cfdiPage,
        pageSize: 50,
      };
      if (requestId) filters.downloadRequestId = requestId;
      if (filterRfc) {
        if (downloadType === 'recibidos') {
          filters.rfcEmisor = filterRfc;
        } else {
          filters.rfcReceptor = filterRfc;
        }
      }
      if (filterTipo) filters.tipoComprobante = filterTipo;
      if (filterEstado) filters.estado = filterEstado;

      const result = await satDescargaService.getCfdis(filters as any);
      setCfdis(result.data);
      setCfdiCount(result.count);
    } catch (err) {
      console.error('Error loading CFDIs:', err);
    } finally {
      setCfdiLoading(false);
    }
  }, [cfdiPage, filterRfc, filterTipo, filterEstado, downloadType]);

  useEffect(() => {
    if (showResults) {
      loadCfdis(selectedRequestId || undefined);
    }
  }, [showResults, cfdiPage, loadCfdis, selectedRequestId]);

  const handleSubmitQuery = async () => {
    if (!dateStart || !dateEnd) {
      setSubmitError('Selecciona fechas de inicio y fin');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);
      setSubmitSuccess(null);

      const startFormatted = `${dateStart} 00:00:00`;
      const endFormatted = `${dateEnd} 23:59:59`;

      const result = await satDescargaService.submitQuery(
        startFormatted, endFormatted, downloadType, requestType, documentStatus
      );

      if (result.success) {
        setSubmitSuccess(result.message);
        await loadRequests();
      } else {
        setSubmitError(result.error || 'Error al enviar solicitud');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al enviar solicitud';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (request: SatDownloadRequest) => {
    if (!request.request_id) return;
    try {
      setVerifyingId(request.id);
      const result = await satDescargaService.verifyQuery(request.request_id);

      if (result.success && result.status === 'finished') {
        setSubmitSuccess(`Solicitud lista. ${result.packagesCount} paquete(s) disponible(s).`);
      }
      await loadRequests();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al verificar';
      setSubmitError(msg);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDownload = async (request: SatDownloadRequest) => {
    if (!request.request_id || !request.package_ids?.length) return;
    try {
      setDownloadingId(request.id);
      setSubmitError(null);

      const result = await satDescargaService.downloadPackages(
        request.request_id, request.package_ids
      );

      if (result.success) {
        setSubmitSuccess(result.message);
        await loadRequests();
        setSelectedRequestId(request.id);
        setShowResults(true);
        setCfdiPage(0);
      } else {
        setSubmitError(result.error || 'Error al descargar');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al descargar';
      setSubmitError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleViewResults = (request: SatDownloadRequest) => {
    setSelectedRequestId(request.id);
    setViewingDownloadType(request.download_type as 'emitidos' | 'recibidos');
    setShowResults(true);
    setCfdiPage(0);
  };

  const handleDownloadZip = async (request: SatDownloadRequest) => {
    if (!request.request_id || !request.package_ids?.length) return;
    try {
      setDownloadingId(request.id);
      setSubmitError(null);

      for (const pkgId of request.package_ids) {
        const result = await satDescargaService.downloadZip(request.request_id, pkgId);
        if (result.success && result.url) {
          const a = document.createElement('a');
          a.href = result.url;
          a.download = `${pkgId}.zip`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } else {
          setSubmitError(result.error || 'Error al obtener el archivo zip');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al descargar zip';
      setSubmitError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleBackfillTaxes = async () => {
    try {
      setBackfilling(true);
      setSubmitError(null);
      const result = await satDescargaService.backfillTaxes();
      setSubmitSuccess(result.message);
      loadCfdis();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar impuestos';
      setSubmitError(msg);
    } finally {
      setBackfilling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
      pending: { bg: 'bg-gray-100', text: 'text-gray-700', icon: <Clock className="w-3 h-3" /> },
      processing: { bg: 'bg-blue-100', text: 'text-blue-700', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
      finished: { bg: 'bg-green-100', text: 'text-green-700', icon: <CheckCircle className="w-3 h-3" /> },
      failed: { bg: 'bg-red-100', text: 'text-red-700', icon: <AlertCircle className="w-3 h-3" /> },
      expired: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: <AlertTriangle className="w-3 h-3" /> },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', icon: <X className="w-3 h-3" /> },
    };
    const s = styles[status] || styles.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
        {s.icon}
        {status}
      </span>
    );
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('es-MX', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN'
    }).format(amount);
  };

  const totalPages = Math.ceil(cfdiCount / 50);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/contabilidad')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-emerald-100 p-2 rounded-lg">
                <CloudDownload className="w-6 h-6 text-emerald-700" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Recuperar CFDI del SAT
                </h1>
                <p className="text-sm text-gray-500">
                  Descarga masiva de comprobantes fiscales emitidos y recibidos
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Config Warning */}
        {configStatus && !configStatus.configured && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-yellow-900">E.firma no configurada</p>
              <p className="text-sm text-yellow-700 mt-1">
                Para descargar CFDI del SAT necesitas configurar tu e.firma (FIEL) en el
                panel de administracion. Ve a Configuracion &gt; SAT e.firma.
              </p>
            </div>
          </div>
        )}

        {/* Query Form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Nueva solicitud de descarga</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha inicio</label>
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha fin</label>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select
                value={downloadType}
                onChange={(e) => setDownloadType(e.target.value as 'emitidos' | 'recibidos')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="recibidos">Recibidos</option>
                <option value="emitidos">Emitidos</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
              <select
                value={documentStatus}
                onChange={(e) => setDocumentStatus(e.target.value as 'active' | 'cancelled' | 'undefined')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="active">Vigente</option>
              </select>
            </div>
          </div>

          {/* Messages */}
          {submitError && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700">{submitError}</p>
            </div>
          )}
          {submitSuccess && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-700">{submitSuccess}</p>
            </div>
          )}

          <button
            onClick={handleSubmitQuery}
            disabled={submitting || !configStatus?.configured}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Solicitar descarga al SAT
          </button>
        </div>

        {/* Active Requests */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Solicitudes</h2>
            <button
              onClick={loadRequests}
              disabled={requestsLoading}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${requestsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {requests.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No hay solicitudes registradas. Envía una nueva solicitud arriba.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Periodo</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Tipo</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Formato</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Estado</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-600">CFDIs</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Fecha</th>
                    <th className="text-right py-2 px-3 font-medium text-gray-600">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2.5 px-3">
                        <span className="text-xs">
                          {formatDate(req.date_start)} - {formatDate(req.date_end)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 capitalize">{req.download_type}</td>
                      <td className="py-2.5 px-3 capitalize">{req.request_type}</td>
                      <td className="py-2.5 px-3">{getStatusBadge(req.status)}</td>
                      <td className="py-2.5 px-3">{req.cfdis_count || '-'}</td>
                      <td className="py-2.5 px-3 text-xs text-gray-500">{formatDate(req.created_at)}</td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {req.status === 'processing' && (
                            <button
                              onClick={() => handleVerify(req)}
                              disabled={verifyingId === req.id}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Verificar estado"
                            >
                              {verifyingId === req.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <RefreshCw className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          {req.status === 'finished' && req.package_ids?.length > 0 && req.cfdis_count === 0 && (
                            <button
                              onClick={() => handleDownload(req)}
                              disabled={downloadingId === req.id}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Descargar paquetes"
                            >
                              {downloadingId === req.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Download className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          {req.cfdis_count > 0 && (
                            <>
                              <button
                                onClick={() => handleViewResults(req)}
                                className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                title="Ver resultados"
                              >
                                <FileText className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDownloadZip(req)}
                                disabled={downloadingId === req.id}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Descargar ZIP"
                              >
                                {downloadingId === req.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Archive className="w-4 h-4" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* CFDI Excel Report */}
        <CfdiExcelReport />

        {/* CFDI Results */}
        {showResults && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-gray-900">
                  Resultados ({cfdiCount} CFDI)
                </h2>
                <button
                  onClick={() => setShowResults(false)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBackfillTaxes}
                  disabled={backfilling}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-50"
                  title="Re-leer impuestos de XMLs almacenados"
                >
                  {backfilling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Actualizar Impuestos
                </button>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    showFilters ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filtros
                </button>
              </div>
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
                <input
                  type="text"
                  placeholder="Buscar por RFC..."
                  value={filterRfc}
                  onChange={(e) => { setFilterRfc(e.target.value); setCfdiPage(0); }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <select
                  value={filterTipo}
                  onChange={(e) => { setFilterTipo(e.target.value); setCfdiPage(0); }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">Todos los tipos</option>
                  <option value="I">Ingreso</option>
                  <option value="E">Egreso</option>
                  <option value="T">Traslado</option>
                  <option value="N">Nomina</option>
                  <option value="P">Pago</option>
                </select>
                <select
                  value={filterEstado}
                  onChange={(e) => { setFilterEstado(e.target.value); setCfdiPage(0); }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">Todos los estados</option>
                  <option value="vigente">Vigente</option>
                  <option value="cancelado">Cancelado</option>
                </select>
              </div>
            )}

            {/* Table */}
            {cfdiLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : cfdis.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                No se encontraron CFDI con los filtros aplicados.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">UUID</th>
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">
                          {viewingDownloadType === 'emitidos' ? 'RFC Receptor' : 'RFC Emisor'}
                        </th>
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">
                          {viewingDownloadType === 'emitidos' ? 'Nombre Receptor' : 'Nombre Emisor'}
                        </th>
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Fecha</th>
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Tipo</th>
                        <th className="text-right py-2 px-2 font-medium text-gray-600 text-xs">Total</th>
                        <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Estado</th>
                        <th className="text-right py-2 px-2 font-medium text-gray-600 text-xs">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cfdis.map((cfdi) => (
                        <tr key={cfdi.id} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="py-2 px-2">
                            <span className="font-mono text-xs text-gray-500">
                              {cfdi.uuid_cfdi?.substring(0, 8)}...
                            </span>
                          </td>
                          <td className="py-2 px-2 font-mono text-xs">
                            {viewingDownloadType === 'emitidos' ? cfdi.rfc_receptor : cfdi.rfc_emisor}
                          </td>
                          <td className="py-2 px-2 text-xs max-w-[150px] truncate">
                            {viewingDownloadType === 'emitidos' ? (cfdi.nombre_receptor || '-') : (cfdi.nombre_emisor || '-')}
                          </td>
                          <td className="py-2 px-2 text-xs text-gray-500">
                            {formatDate(cfdi.fecha_emision)}
                          </td>
                          <td className="py-2 px-2">
                            <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                              {cfdi.tipo_comprobante || '-'}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right text-xs font-medium">
                            {formatCurrency(cfdi.total)}
                          </td>
                          <td className="py-2 px-2">
                            <span className={`text-xs px-1.5 py-0.5 rounded ${
                              cfdi.estado === 'vigente'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {cfdi.estado}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right">
                            {viewingDownloadType === 'emitidos' ? (
                              <span className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium">
                                Ingreso
                              </span>
                            ) : cfdi.expense_id ? (
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                                <CheckCircle className="w-3 h-3" />
                                {cfdi.expense_id}
                              </span>
                            ) : (
                              <button
                                onClick={() => setExpenseModalCfdi(cfdi)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                                title="Crear gasto desde este CFDI"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Gasto
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500">
                      Mostrando {cfdiPage * 50 + 1} - {Math.min((cfdiPage + 1) * 50, cfdiCount)} de {cfdiCount}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCfdiPage(p => Math.max(0, p - 1))}
                        disabled={cfdiPage === 0}
                        className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm text-gray-600">
                        {cfdiPage + 1} / {totalPages}
                      </span>
                      <button
                        onClick={() => setCfdiPage(p => Math.min(totalPages - 1, p + 1))}
                        disabled={cfdiPage >= totalPages - 1}
                        className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Expense Creation Modal */}
      {expenseModalCfdi && (
        <CfdiExpenseModal
          cfdi={expenseModalCfdi}
          onClose={() => setExpenseModalCfdi(null)}
          onCreated={(expenseId) => {
            setExpenseModalCfdi(null);
            setSubmitSuccess(`Gasto ${expenseId} creado exitosamente.`);
            setCfdis(prev => prev.map(c =>
              c.id === expenseModalCfdi.id ? { ...c, expense_id: expenseId } : c
            ));
          }}
        />
      )}
    </div>
  );
};

export default RecuperarCfdi;
