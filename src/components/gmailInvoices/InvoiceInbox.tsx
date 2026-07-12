import React, { useState, useEffect, useRef } from 'react';
import { Mail, FileText, Code, CircleCheck as CheckCircle, Circle as XCircle, Clock, Eye, Trash2, CircleAlert as AlertCircle, X, RotateCcw, Zap } from 'lucide-react';
import { gmailInvoiceService } from '../../services/gmailInvoiceService';
import { GmailInvoiceImport } from '../../types/gmailConfig';
import InvoicePreview from './InvoicePreview';

interface InvoiceInboxProps {
  onStatsChange: () => void;
}

const InvoiceInbox: React.FC<InvoiceInboxProps> = ({ onStatsChange }) => {
  const [imports, setImports] = useState<GmailInvoiceImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('pending');
  const [selectedImport, setSelectedImport] = useState<GmailInvoiceImport | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [reprocessMessage, setReprocessMessage] = useState<string | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadImports();
    setSelectedIds(new Set());
  }, [filter]);

  useEffect(() => {
    if (selectAllRef.current) {
      const allSelected = imports.length > 0 && selectedIds.size === imports.length;
      const someSelected = selectedIds.size > 0 && selectedIds.size < imports.length;
      selectAllRef.current.checked = allSelected;
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [selectedIds, imports]);

  const loadImports = async () => {
    try {
      setLoading(true);
      const data = await gmailInvoiceService.getImports(filter || undefined);
      setImports(data);
    } catch (err) {
      console.error('Error loading imports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await gmailInvoiceService.deleteImport(id);
      setImports(prev => prev.filter(i => i.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setDeleteConfirm(null);
      onStatsChange();
    } catch (err) {
      console.error('Error deleting import:', err);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      await gmailInvoiceService.deleteImports(Array.from(selectedIds));
      setImports(prev => prev.filter(i => !selectedIds.has(i.id)));
      setSelectedIds(new Set());
      setBulkDeleteConfirm(false);
      onStatsChange();
    } catch (err) {
      console.error('Error bulk deleting imports:', err);
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === imports.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(imports.map(i => i.id)));
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleReprocessRules = async () => {
    setReprocessing(true);
    setReprocessMessage(null);
    try {
      const result = await gmailInvoiceService.applyRulesToImports();
      if (result.matched > 0 || result.discarded > 0) {
        setReprocessMessage(`${result.matched} clasificados, ${result.discarded} descartados`);
        loadImports();
        onStatsChange();
      } else {
        setReprocessMessage('Ninguna regla coincidio con los emails pendientes');
      }
      setTimeout(() => setReprocessMessage(null), 4000);
    } catch (err) {
      console.error('Error reprocessing rules:', err);
      setReprocessMessage('Error al aplicar reglas');
      setTimeout(() => setReprocessMessage(null), 4000);
    } finally {
      setReprocessing(false);
    }
  };

  const handleApproved = () => {
    loadImports();
    onStatsChange();
    setSelectedImport(null);
  };

  const handleRejected = () => {
    loadImports();
    onStatsChange();
    setSelectedImport(null);
  };

  const getSourceIcon = (sourceType: string) => {
    switch (sourceType) {
      case 'xml': return <Code className="w-4 h-4 text-green-600" />;
      case 'pdf': return <FileText className="w-4 h-4 text-red-600" />;
      default: return <Mail className="w-4 h-4 text-blue-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800"><Clock className="w-3 h-3" /> Pendiente</span>;
      case 'approved':
        return <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-800"><CheckCircle className="w-3 h-3" /> Aprobado</span>;
      case 'rejected':
        return <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-800"><XCircle className="w-3 h-3" /> Rechazado</span>;
      case 'error':
        return <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-800"><AlertCircle className="w-3 h-3" /> Error</span>;
      default:
        return null;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.5) return 'text-amber-600';
    return 'text-red-600';
  };

  const formatCurrency = (amount: number | undefined) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
  };

  if (selectedImport) {
    return (
      <InvoicePreview
        invoiceImport={selectedImport}
        onBack={() => setSelectedImport(null)}
        onApproved={handleApproved}
        onRejected={handleRejected}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter tabs + Reprocess */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'pending', label: 'Pendientes' },
            { key: 'approved', label: 'Aprobados' },
            { key: 'rejected', label: 'Rechazados' },
            { key: '', label: 'Todos' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                filter === f.key
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filter === 'pending' && imports.length > 0 && (
          <button
            onClick={handleReprocessRules}
            disabled={reprocessing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            title="Aplicar reglas a emails pendientes"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${reprocessing ? 'animate-spin' : ''}`} />
            {reprocessing ? 'Aplicando...' : 'Reprocesar reglas'}
          </button>
        )}
      </div>

      {/* Reprocess result message */}
      {reprocessMessage && (
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-800 rounded-lg text-xs font-medium">
          <Zap className="w-3.5 h-3.5" />
          {reprocessMessage}
        </div>
      )}

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-900 text-white rounded-lg">
          <span className="text-sm font-medium">
            {selectedIds.size} {selectedIds.size === 1 ? 'seleccionado' : 'seleccionados'}
          </span>
          <div className="flex-1" />
          {bulkDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-300">Confirmar eliminacion?</span>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="px-3 py-1 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {bulkDeleting ? 'Eliminando...' : 'Si, eliminar'}
              </button>
              <button
                onClick={() => setBulkDeleteConfirm(false)}
                className="px-3 py-1 text-xs font-medium bg-gray-700 text-gray-200 rounded hover:bg-gray-600 transition-colors"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setBulkDeleteConfirm(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Eliminar seleccionados
            </button>
          )}
          <button
            onClick={() => { setSelectedIds(new Set()); setBulkDeleteConfirm(false); }}
            className="p-1 text-gray-400 hover:text-white rounded transition-colors"
            title="Deseleccionar todo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Import list */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        </div>
      ) : imports.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Mail className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">
            {filter === 'pending' ? 'No hay facturas pendientes de revision' : 'No se encontraron registros'}
          </p>
          <p className="text-gray-400 text-xs mt-1">
            Sincroniza tu correo para buscar nuevas facturas
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
                    />
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Fuente</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Remitente</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Asunto</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Confianza</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Fecha</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {imports.map(imp => (
                  <tr
                    key={imp.id}
                    className={`transition-colors ${
                      selectedIds.has(imp.id) ? 'bg-red-50/50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <td className="w-10 px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(imp.id)}
                        onChange={() => handleSelectRow(imp.id)}
                        className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getSourceIcon(imp.source_type)}
                        <span className="text-xs text-gray-500 uppercase">{imp.source_type}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-gray-900 font-medium truncate max-w-[180px]">{imp.from_name}</p>
                        <p className="text-gray-500 text-xs truncate max-w-[180px]">{imp.from_email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-gray-700 truncate max-w-[220px]">{imp.subject}</p>
                      {imp.attachment_filename && (
                        <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[220px]">{imp.attachment_filename}</p>
                      )}
                      {imp.matched_rule_id && (
                        <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-medium text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                          <Zap className="w-2.5 h-2.5" />
                          Regla aplicada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {formatCurrency(imp.extracted_data?.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${getConfidenceColor(imp.extracted_data?.confidence || 0)}`}>
                        {Math.round((imp.extracted_data?.confidence || 0) * 100)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {new Date(imp.received_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(imp.status)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setSelectedImport(imp)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                          title="Ver detalle"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {deleteConfirm === imp.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(imp.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                            >
                              Si
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(imp.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceInbox;
