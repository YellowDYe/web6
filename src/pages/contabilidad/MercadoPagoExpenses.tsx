import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Wallet, Clock, CircleCheck as CheckCircle, X as XCircle, Loader as Loader2, Eye, ThumbsDown, Trash2, ListFilter as Filter } from 'lucide-react';
import { mercadoPagoConfigService } from '../../services/mercadoPagoConfigService';
import { mercadoPagoMovementService, MercadoPagoMovement, MovementStats, MovementFilters } from '../../services/mercadoPagoMovementService';
import MercadoPagoExpenseModal from '../../components/mercadoPago/MercadoPagoExpenseModal';
import MercadoPagoRules from '../../components/mercadoPago/MercadoPagoRules';

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  withdrawal: 'Retiro',
  transfer: 'Transferencia',
  purchase: 'Compra / Pago',
  fee: 'Comision',
  sale: 'Venta',
  refund: 'Reembolso',
  other: 'Otro',
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pendiente', color: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Aprobado', color: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Rechazado', color: 'bg-red-100 text-red-800' },
};

const MercadoPagoExpenses: React.FC = () => {
  const navigate = useNavigate();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<'movements' | 'rules'>('movements');
  const [movements, setMovements] = useState<MercadoPagoMovement[]>([]);
  const [stats, setStats] = useState<MovementStats>({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState('pending');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 25;

  // Modal
  const [selectedMovement, setSelectedMovement] = useState<MercadoPagoMovement | null>(null);

  useEffect(() => {
    checkConfig();
  }, []);

  useEffect(() => {
    if (configured) {
      loadMovements();
      loadStats();
    }
  }, [configured, filterStatus, filterType, page, activeTab]);

  const checkConfig = async () => {
    try {
      const config = await mercadoPagoConfigService.getConfig();
      setConfigured(config?.is_active || false);
      setLastSync(config?.last_sync_at || null);
    } catch {
      setConfigured(false);
    }
  };

  const loadMovements = async () => {
    setLoading(true);
    try {
      const filters: MovementFilters = { page, pageSize };
      if (filterStatus) filters.status = filterStatus;
      if (filterType) filters.payment_type = filterType;
      const result = await mercadoPagoMovementService.getMovements(filters);
      setMovements(result.data);
      setTotalCount(result.count);
    } catch (err: any) {
      console.error('Error loading movements:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const s = await mercadoPagoMovementService.getMovementStats();
      setStats(s);
    } catch { /* ignore */ }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await mercadoPagoMovementService.syncMovements(30);
      setSyncMessage({
        type: 'success',
        text: `Sincronizacion completada: ${result.new_imported} nuevos, ${result.skipped_duplicates} duplicados omitidos.`,
      });
      await loadMovements();
      await loadStats();
      setLastSync(new Date().toISOString());
    } catch (err: any) {
      setSyncMessage({ type: 'error', text: err.message || 'Error en sincronizacion' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncOutgoing = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await mercadoPagoMovementService.syncOutgoing(30);
      if (result.message) {
        setSyncMessage({ type: 'success', text: result.message });
      } else {
        setSyncMessage({
          type: 'success',
          text: `Egresos sincronizados: ${result.new_imported} nuevos importados de ${result.outgoing_found} encontrados.`,
        });
      }
      await loadMovements();
      await loadStats();
      setLastSync(new Date().toISOString());
    } catch (err: any) {
      setSyncMessage({ type: 'error', text: err.message || 'Error al sincronizar egresos' });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncWithdrawals = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await mercadoPagoMovementService.syncWithdrawals(30);
      if (result.message) {
        setSyncMessage({ type: 'success', text: result.message });
      } else {
        setSyncMessage({
          type: 'success',
          text: `Retiros sincronizados: ${result.new_imported} nuevos importados de ${result.outgoing_found} encontrados.`,
        });
      }
      await loadMovements();
      await loadStats();
      setLastSync(new Date().toISOString());
    } catch (err: any) {
      setSyncMessage({ type: 'error', text: err.message || 'Error al sincronizar retiros' });
    } finally {
      setSyncing(false);
    }
  };

  const handleExpenseCreated = async (expenseId: string) => {
    setSelectedMovement(null);
    setSyncMessage({ type: 'success', text: `Gasto ${expenseId} creado correctamente` });
    await loadMovements();
    await loadStats();
    setTimeout(() => setSyncMessage(null), 4000);
  };

  const handleReject = async (id: string) => {
    try {
      await mercadoPagoMovementService.rejectMovement(id, 'Descartado manualmente');
      await loadMovements();
      await loadStats();
    } catch (err: any) {
      setSyncMessage({ type: 'error', text: err.message });
    }
  };

  const handleDeleteSelected = async (id: string) => {
    if (!confirm('Eliminar este movimiento?')) return;
    try {
      await mercadoPagoMovementService.deleteMovements([id]);
      await loadMovements();
      await loadStats();
    } catch (err: any) {
      setSyncMessage({ type: 'error', text: err.message });
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  if (configured === null) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-cyan-600" />
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="min-h-full bg-gray-50 p-6">
        <button onClick={() => navigate('/contabilidad')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" /> Volver a Contabilidad
        </button>
        <div className="max-w-md mx-auto text-center py-16">
          <div className="bg-cyan-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-8 h-8 text-cyan-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Mercado Pago no configurado</h2>
          <p className="text-gray-500 mb-6">
            Para importar movimientos de Mercado Pago, primero configura tu Access Token en la seccion de Administracion.
          </p>
          <button
            onClick={() => navigate('/admin')}
            className="px-5 py-2.5 bg-cyan-600 text-white font-medium rounded-lg hover:bg-cyan-700 transition-colors"
          >
            Ir a Configuracion
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/contabilidad')} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-cyan-100 p-2 rounded-lg">
                <Wallet className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Gastos Mercado Pago</h1>
                <p className="text-xs text-gray-500">
                  {lastSync ? `Ultima sincronizacion: ${new Date(lastSync).toLocaleString('es-MX')}` : 'Sin sincronizar'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 text-sm"
            >
              {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
              Sincronizar Ingresos
            </button>
            <button
              onClick={handleSyncOutgoing}
              disabled={syncing}
              className="inline-flex items-center px-4 py-2 border border-cyan-600 text-cyan-700 hover:bg-cyan-50 font-medium rounded-lg transition-colors disabled:opacity-50 text-sm"
            >
              {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
              Sincronizar Egresos
            </button>
            <button
              onClick={handleSyncWithdrawals}
              disabled={syncing}
              className="inline-flex items-center px-4 py-2 border border-cyan-600 text-cyan-700 hover:bg-cyan-50 font-medium rounded-lg transition-colors disabled:opacity-50 text-sm"
            >
              {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
              Sincronizar Retiros
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Sync message */}
        {syncMessage && (
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm ${
            syncMessage.type === 'success' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-700 bg-red-50 border-red-200'
          }`}>
            {syncMessage.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            <span>{syncMessage.text}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => { setFilterStatus('pending'); setActiveTab('movements'); setPage(0); }}
            className={`bg-white rounded-lg border px-4 py-3 text-left cursor-pointer transition-all hover:shadow-md ${filterStatus === 'pending' && activeTab === 'movements' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-gray-200 hover:border-amber-300'}`}
          >
            <p className="text-xs text-gray-500 uppercase tracking-wide">Pendientes</p>
            <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
          </button>
          <button
            onClick={() => { setFilterStatus('approved'); setActiveTab('movements'); setPage(0); }}
            className={`bg-white rounded-lg border px-4 py-3 text-left cursor-pointer transition-all hover:shadow-md ${filterStatus === 'approved' && activeTab === 'movements' ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-gray-200 hover:border-emerald-300'}`}
          >
            <p className="text-xs text-gray-500 uppercase tracking-wide">Aprobados</p>
            <p className="text-2xl font-bold text-emerald-600">{stats.approved}</p>
          </button>
          <button
            onClick={() => { setFilterStatus('rejected'); setActiveTab('movements'); setPage(0); }}
            className={`bg-white rounded-lg border px-4 py-3 text-left cursor-pointer transition-all hover:shadow-md ${filterStatus === 'rejected' && activeTab === 'movements' ? 'border-red-400 ring-2 ring-red-200' : 'border-gray-200 hover:border-red-300'}`}
          >
            <p className="text-xs text-gray-500 uppercase tracking-wide">Rechazados</p>
            <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
          </button>
          <button
            onClick={() => { setFilterStatus(''); setActiveTab('movements'); setPage(0); }}
            className={`bg-white rounded-lg border px-4 py-3 text-left cursor-pointer transition-all hover:shadow-md ${filterStatus === '' && activeTab === 'movements' ? 'border-gray-400 ring-2 ring-gray-200' : 'border-gray-200 hover:border-gray-300'}`}
          >
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('movements')}
              className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
                activeTab === 'movements' ? 'text-cyan-700 border-b-2 border-cyan-600 bg-cyan-50/50' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Movimientos
            </button>
            <button
              onClick={() => setActiveTab('rules')}
              className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
                activeTab === 'rules' ? 'text-cyan-700 border-b-2 border-cyan-600 bg-cyan-50/50' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Reglas
            </button>
          </div>

          <div className="p-4">
            {activeTab === 'movements' ? (
              <div className="space-y-4">
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <select
                    value={filterStatus}
                    onChange={(e) => { setFilterStatus(e.target.value); setPage(0); }}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-cyan-500 outline-none"
                  >
                    <option value="">Todos</option>
                    <option value="pending">Pendientes</option>
                    <option value="approved">Aprobados</option>
                    <option value="rejected">Rechazados</option>
                  </select>
                  <select
                    value={filterType}
                    onChange={(e) => { setFilterType(e.target.value); setPage(0); }}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-cyan-500 outline-none"
                  >
                    <option value="">Todos los tipos</option>
                    <option value="withdrawal">Retiro</option>
                    <option value="transfer">Transferencia</option>
                    <option value="purchase">Compra / Pago</option>
                    <option value="fee">Comision</option>
                    <option value="sale">Venta</option>
                    <option value="refund">Reembolso</option>
                  </select>
                  <span className="text-xs text-gray-400 ml-auto">{totalCount} resultados</span>
                </div>

                {/* Table */}
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-5 h-5 animate-spin text-cyan-600" />
                  </div>
                ) : movements.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 text-sm">
                    No hay movimientos {filterStatus ? `con estado "${filterStatus}"` : ''}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Fecha</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">ID</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Descripcion</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Titular / Motivo</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600 text-xs">Tipo</th>
                          <th className="text-right py-2 px-2 font-medium text-gray-600 text-xs">Monto</th>
                          <th className="text-right py-2 px-2 font-medium text-gray-600 text-xs">Comision MP</th>
                          <th className="text-center py-2 px-2 font-medium text-gray-600 text-xs">Estado</th>
                          <th className="text-right py-2 px-2 font-medium text-gray-600 text-xs">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {movements.map(m => (
                          <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-2 text-xs text-gray-600">
                              {new Date(m.date_created).toLocaleDateString('es-MX')}
                            </td>
                            <td className="py-2 px-2 text-xs font-mono text-gray-500">{m.movement_id}</td>
                            <td className="py-2 px-2 text-xs max-w-[180px] truncate" title={m.description}>
                              {m.description}
                            </td>
                            <td className="py-2 px-2 text-xs max-w-[160px] truncate text-gray-500" title={m.concepto || ''}>
                              {m.concepto || <span className="text-gray-300">—</span>}
                            </td>
                            <td className="py-2 px-2">
                              <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded">
                                {PAYMENT_TYPE_LABELS[m.payment_type] || m.payment_type}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-xs text-right font-medium">
                              ${Math.abs(m.transaction_amount).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-2 px-2 text-xs text-right text-red-600">
                              {m.fee_amount > 0 ? `$${m.fee_amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : '-'}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${STATUS_LABELS[m.import_status]?.color || 'bg-gray-100 text-gray-600'}`}>
                                {STATUS_LABELS[m.import_status]?.label || m.import_status}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-right">
                              <div className="flex items-center justify-end gap-1">
                                {m.import_status === 'pending' && (
                                  <>
                                    <button
                                      onClick={() => setSelectedMovement(m)}
                                      className="p-1 text-cyan-600 hover:bg-cyan-50 rounded transition-colors"
                                      title="Crear gasto"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleReject(m.id)}
                                      className="p-1 text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                      title="Descartar"
                                    >
                                      <ThumbsDown className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                {m.import_status === 'approved' && m.expense_id && (
                                  <span className="text-xs text-emerald-600 font-mono">{m.expense_id}</span>
                                )}
                                <button
                                  onClick={() => handleDeleteSelected(m.id)}
                                  className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-gray-500">
                      Pagina {page + 1} de {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(Math.max(0, page - 1))}
                        disabled={page === 0}
                        className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Anterior
                      </button>
                      <button
                        onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                        disabled={page >= totalPages - 1}
                        className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <MercadoPagoRules />
            )}
          </div>
        </div>
      </div>

      {/* Expense Modal */}
      {selectedMovement && (
        <MercadoPagoExpenseModal
          movement={selectedMovement}
          onClose={() => setSelectedMovement(null)}
          onCreated={handleExpenseCreated}
        />
      )}

    </div>
  );
};

export default MercadoPagoExpenses;
