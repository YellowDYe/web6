import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Inbox, BookOpen, RefreshCw, ArrowLeft, CircleAlert as AlertCircle, Bug, X } from 'lucide-react';
import InvoiceInbox from '../../components/gmailInvoices/InvoiceInbox';
import InvoiceRules from '../../components/gmailInvoices/InvoiceRules';
import { gmailConfigService } from '../../services/gmailConfigService';
import { gmailInvoiceService } from '../../services/gmailInvoiceService';

type Tab = 'inbox' | 'rules';

interface DebugMessage {
  id: string;
  from: string;
  subject: string;
  date: string;
  already_imported: boolean;
}

interface DebugResult {
  debug: boolean;
  total_messages_from_api: number;
  pages: { page: number; messagesInPage: number; hasNextPage: boolean }[];
  already_in_db: number;
  would_be_new: number;
  celonis_found: boolean;
  celonis_messages: { id: string; from: string; subject: string; date: string }[];
  all_messages: DebugMessage[];
}

const FacturasEmail: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('inbox');
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, error: 0 });
  const [debugging, setDebugging] = useState(false);
  const [debugResult, setDebugResult] = useState<DebugResult | null>(null);
  const [debugFilter, setDebugFilter] = useState('');
  const [forceImporting, setForceImporting] = useState(false);

  useEffect(() => {
    checkConnection();
    loadStats();
  }, []);

  const checkConnection = async () => {
    const config = await gmailConfigService.getConfig();
    setIsConnected(config?.is_active ?? false);
  };

  const loadStats = async () => {
    try {
      const s = await gmailInvoiceService.getImportStats();
      setStats(s);
    } catch {
      // silently fail
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/gmail-sync`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const result = await response.json();
      if (response.ok) {
        // Auto-apply rules to all pending imports after sync
        const ruleResult = await gmailInvoiceService.applyRulesToImports();
        const parts = [`${result.processed} emails nuevos procesados`];
        if (result.remaining > 0) {
          parts.push(`${result.remaining} pendientes en cola`);
        }
        if (result.skipped > 0) {
          parts.push(`${result.skipped} omitidos`);
        }
        if (result.insert_failures > 0) {
          parts.push(`${result.insert_failures} fallos de insercion`);
        }
        if (result.errors > 0) {
          parts.push(`${result.errors} con error`);
        }
        if (ruleResult.matched > 0 || ruleResult.discarded > 0) {
          parts.push(`Reglas: ${ruleResult.matched} clasificados, ${ruleResult.discarded} descartados`);
        }
        console.log('Gmail sync result:', JSON.stringify(result, null, 2));
        setSyncMessage({ type: 'success', text: parts.join('. ') });
        loadStats();
      } else {
        setSyncMessage({ type: 'error', text: result.error || 'Error en sincronizacion' });
      }
    } catch {
      setSyncMessage({ type: 'error', text: 'Error de conexion' });
    } finally {
      setSyncing(false);
    }
  };

  const handleDebugSync = async () => {
    setDebugging(true);
    setDebugResult(null);
    setSyncMessage(null);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/gmail-sync?debug=true`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const result = await response.json();
      if (response.ok && result.debug) {
        setDebugResult(result);
      } else {
        setSyncMessage({ type: 'error', text: result.error || 'Error en debug sync' });
      }
    } catch {
      setSyncMessage({ type: 'error', text: 'Error de conexion en debug' });
    } finally {
      setDebugging(false);
    }
  };

  const handleForceImport = async (messageIds: string[]) => {
    setForceImporting(true);
    setSyncMessage(null);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/gmail-sync?force_ids=${messageIds.join(',')}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const result = await response.json();
      console.log('Force import result:', JSON.stringify(result, null, 2));

      if (response.ok && result.results) {
        const successes = result.results.filter((r: { status: string }) => r.status === 'success').length;
        const failures = result.results.filter((r: { status: string }) => r.status !== 'success' && r.status !== 'already_exists');
        const details = result.results.map((r: { id: string; status: string; detail: string }) => `${r.id}: ${r.status}`).join(', ');
        setSyncMessage({
          type: successes > 0 ? 'success' : 'error',
          text: `Force import: ${successes} importados. ${failures.length > 0 ? `Fallos: ${failures.map((f: { detail: string }) => f.detail).join('; ')}` : ''} [${details}]`,
        });
        loadStats();
      } else {
        setSyncMessage({ type: 'error', text: result.error || 'Error en force import' });
      }
    } catch {
      setSyncMessage({ type: 'error', text: 'Error de conexion en force import' });
    } finally {
      setForceImporting(false);
    }
  };

  const tabs = [
    { key: 'inbox' as Tab, label: 'Bandeja', icon: <Inbox className="w-4 h-4" /> },
    { key: 'rules' as Tab, label: 'Reglas', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/contabilidad')}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="bg-red-100 p-2 rounded-lg">
                <Mail className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  Facturas por Email
                </h1>
                <p className="text-sm text-gray-600 mt-0.5">
                  Extrae datos de facturas desde tu correo Gmail
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Stats badges */}
              {stats.pending > 0 && (
                <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1 rounded-full">
                  {stats.pending} pendientes
                </span>
              )}

              {/* Sync button */}
              {isConnected && (
                <>
                  <button
                    onClick={handleDebugSync}
                    disabled={debugging || syncing}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                    title="Debug: ver todos los emails que reporta la API"
                  >
                    <Bug className={`w-4 h-4 ${debugging ? 'animate-pulse' : ''}`} />
                    {debugging ? 'Analizando...' : 'Debug'}
                  </button>
                  <button
                    onClick={handleSync}
                    disabled={syncing}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Sincronizando...' : 'Sincronizar Gmail'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8">
        {/* Sync message */}
        {syncMessage && (
          <div className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${
            syncMessage.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}>
            {syncMessage.type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            {syncMessage.text}
          </div>
        )}

        {/* Debug results panel */}
        {debugResult && (
          <div className="mb-4 bg-gray-900 text-gray-100 rounded-lg p-4 text-xs font-mono overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-green-400">Debug: Gmail API Raw Results</h3>
              <button onClick={() => setDebugResult(null)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="bg-gray-800 rounded p-2">
                <div className="text-gray-400">Total API</div>
                <div className="text-lg font-bold text-white">{debugResult.total_messages_from_api}</div>
              </div>
              <div className="bg-gray-800 rounded p-2">
                <div className="text-gray-400">Pages</div>
                <div className="text-lg font-bold text-white">{debugResult.pages.length}</div>
              </div>
              <div className="bg-gray-800 rounded p-2">
                <div className="text-gray-400">Already in DB</div>
                <div className="text-lg font-bold text-blue-400">{debugResult.already_in_db}</div>
              </div>
              <div className="bg-gray-800 rounded p-2">
                <div className="text-gray-400">Would be new</div>
                <div className="text-lg font-bold text-green-400">{debugResult.would_be_new}</div>
              </div>
            </div>

            {/* Celonis specific check */}
            <div className={`mb-4 p-2 rounded ${debugResult.celonis_found ? 'bg-green-900/50 border border-green-700' : 'bg-red-900/50 border border-red-700'}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">{debugResult.celonis_found ? 'CELONIS FOUND' : 'CELONIS NOT FOUND'}</span>
                {debugResult.celonis_messages.length > 0 && (
                  <button
                    onClick={() => handleForceImport(debugResult.celonis_messages.map((m) => m.id))}
                    disabled={forceImporting}
                    className="px-3 py-1 text-xs font-bold bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                  >
                    {forceImporting ? 'Importando...' : 'FORCE IMPORT CELONIS'}
                  </button>
                )}
              </div>
              {debugResult.celonis_messages.length > 0 && (
                <div className="mt-1">
                  {debugResult.celonis_messages.map((m) => (
                    <div key={m.id} className="text-green-300">
                      ID: {m.id} | From: {m.from} | Subject: {m.subject} | Date: {m.date}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pagination info */}
            <div className="mb-3 text-gray-400">
              {debugResult.pages.map((p) => (
                <span key={p.page} className="mr-3">
                  Page {p.page}: {p.messagesInPage} msgs {p.hasNextPage ? '(more...)' : '(last)'}
                </span>
              ))}
            </div>

            {/* Filter */}
            <div className="mb-3">
              <input
                type="text"
                value={debugFilter}
                onChange={(e) => setDebugFilter(e.target.value)}
                placeholder="Filtrar por from, subject, id..."
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-gray-200 placeholder-gray-500 text-xs"
              />
            </div>

            {/* Message list */}
            <div className="max-h-96 overflow-y-auto space-y-0.5">
              {debugResult.all_messages
                .filter((m) => {
                  if (!debugFilter) return true;
                  const f = debugFilter.toLowerCase();
                  return m.from.toLowerCase().includes(f) || m.subject.toLowerCase().includes(f) || m.id.toLowerCase().includes(f);
                })
                .map((m, i) => (
                  <div
                    key={m.id}
                    className={`flex items-start gap-2 py-1 px-2 rounded ${
                      m.already_imported ? 'text-gray-500' : 'text-gray-200 bg-gray-800/50'
                    }`}
                  >
                    <span className="text-gray-600 w-6 text-right flex-shrink-0">{i + 1}.</span>
                    <span className={`w-4 flex-shrink-0 ${m.already_imported ? 'text-blue-500' : 'text-yellow-500'}`}>
                      {m.already_imported ? 'DB' : 'NEW'}
                    </span>
                    <span className="w-32 flex-shrink-0 truncate text-cyan-400">{m.from.split('<')[0].trim() || m.from}</span>
                    <span className="flex-1 truncate">{m.subject}</span>
                    <span className="text-gray-500 flex-shrink-0 w-28 text-right">{m.date ? new Date(m.date).toLocaleDateString('es-MX', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Not connected warning */}
        {isConnected === false && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-900">Gmail no conectado</p>
              <p className="text-sm text-amber-700 mt-0.5">
                Configura la integracion con Gmail en{' '}
                <button
                  onClick={() => navigate('/admin')}
                  className="underline font-medium hover:text-amber-900"
                >
                  Administracion &gt; Configuracion
                </button>
                {' '}para comenzar a importar facturas.
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === tab.key
                  ? 'border-red-600 text-red-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.key === 'inbox' && stats.pending > 0 && (
                <span className="ml-1 bg-red-100 text-red-700 text-xs font-medium px-1.5 py-0.5 rounded-full">
                  {stats.pending}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'inbox' && <InvoiceInbox onStatsChange={loadStats} />}
        {activeTab === 'rules' && <InvoiceRules />}
      </div>
    </div>
  );
};

export default FacturasEmail;
