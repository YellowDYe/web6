import { useState, useEffect, useCallback } from 'react';
import { Megaphone, Plus, Users, Send, Trash2, Eye, Play, ChevronDown, ChevronUp, CircleCheck as CheckCircle, Circle as XCircle, TriangleAlert as AlertTriangle, Loader as Loader2, Pencil, X } from 'lucide-react';
import { crmService, CrmCampaign, CrmCohort, CohortFilterRules, CohortCustomer, CrmExecution } from '../services/crmService';
import { weekService } from '../services/weekService';
import { useAuth } from '../hooks/useAuth';

type TabId = 'campaigns' | 'cohorts';

interface WeekOption {
  week_id: string;
  week_name: string;
}

export default function CRM() {
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('campaigns');
  const canManage = hasPermission('crm_manage');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2.5 bg-emerald-50 rounded-xl">
          <Megaphone className="h-6 w-6 text-emerald-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CRM</h1>
          <p className="text-sm text-gray-500">Campañas de mensajes y segmentación de clientes</p>
        </div>
      </div>

      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            activeTab === 'campaigns'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4" />
            Campañas
          </div>
        </button>
        <button
          onClick={() => setActiveTab('cohorts')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            activeTab === 'cohorts'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Cohorts
          </div>
        </button>
      </div>

      {activeTab === 'campaigns' && <CampaignsTab canManage={canManage} />}
      {activeTab === 'cohorts' && <CohortsTab canManage={canManage} />}
    </div>
  );
}

// ===================== CAMPAIGNS TAB =====================

function CampaignsTab({ canManage }: { canManage: boolean }) {
  const [campaigns, setCampaigns] = useState<CrmCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [executionProgress, setExecutionProgress] = useState<{ current: number; total: number } | null>(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await crmService.getCampaigns();
      setCampaigns(data);
    } catch (err) {
      console.error('Error loading campaigns:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCampaigns(); }, [loadCampaigns]);

  const handleExecute = async (campaign: CrmCampaign) => {
    if (!confirm(`¿Enviar campaña "${campaign.name}" a todos los destinatarios del cohort?`)) return;

    const filterRules = campaign.inline_filter_rules || { include_weeks: [], exclude_weeks: [] };
    setExecutingId(campaign.id);
    setExecutionProgress({ current: 0, total: 0 });

    try {
      await crmService.executeCampaign(campaign, filterRules, (progress) => {
        setExecutionProgress({ current: progress.current, total: progress.total });
      });
      await loadCampaigns();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setExecutingId(null);
      setExecutionProgress(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta campaña?')) return;
    try {
      await crmService.deleteCampaign(id);
      await loadCampaigns();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>;
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium text-sm"
        >
          <Plus className="h-4 w-4" />
          Nueva Campaña
        </button>
      )}

      {showCreate && (
        <CreateCampaignForm
          onCreated={() => { setShowCreate(false); loadCampaigns(); }}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {campaigns.length === 0 && !showCreate && (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
          <Megaphone className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No hay campañas creadas</p>
          <p className="text-sm text-gray-400 mt-1">Crea tu primera campaña para enviar mensajes a tus clientes</p>
        </div>
      )}

      <div className="grid gap-4">
        {campaigns.map(campaign => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            canManage={canManage}
            isExecuting={executingId === campaign.id}
            progress={executingId === campaign.id ? executionProgress : null}
            onExecute={() => handleExecute(campaign)}
            onDelete={() => handleDelete(campaign.id)}
            onUpdated={loadCampaigns}
          />
        ))}
      </div>
    </div>
  );
}

function CampaignCard({
  campaign,
  canManage,
  isExecuting,
  progress,
  onExecute,
  onDelete,
  onUpdated,
}: {
  campaign: CrmCampaign;
  canManage: boolean;
  isExecuting: boolean;
  progress: { current: number; total: number } | null;
  onExecute: () => void;
  onDelete: () => void;
  onUpdated: () => void;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const [executions, setExecutions] = useState<CrmExecution[]>([]);
  const [editing, setEditing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewCustomers, setPreviewCustomers] = useState<CohortCustomer[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [cohortSize, setCohortSize] = useState<number | null>(null);

  useEffect(() => {
    const filterRules = campaign.inline_filter_rules;
    if (filterRules && filterRules.include_weeks?.length > 0) {
      crmService.countCohort(filterRules).then(setCohortSize).catch(() => {});
    }
  }, [campaign.inline_filter_rules]);

  const loadHistory = async () => {
    if (!showHistory) {
      const data = await crmService.getExecutions(campaign.id);
      setExecutions(data);
    }
    setShowHistory(!showHistory);
  };

  const handlePreview = async () => {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    const filterRules = campaign.inline_filter_rules || { include_weeks: [], exclude_weeks: [] };
    if (filterRules.include_weeks.length === 0) return;
    setPreviewing(true);
    try {
      const count = await crmService.countCohort(filterRules);
      setPreviewCount(count);
      const customers = await crmService.resolveCohort(filterRules);
      setPreviewCustomers(customers.slice(0, 50));
      setShowPreview(true);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setPreviewing(false);
    }
  };

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-700',
    active: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    archived: 'bg-yellow-100 text-yellow-700',
  };

  const filterRules = campaign.inline_filter_rules;

  if (editing) {
    return (
      <EditCampaignForm
        campaign={campaign}
        onSaved={() => { setEditing(false); onUpdated(); }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h3 className="font-semibold text-gray-900">{campaign.name}</h3>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[campaign.status] || statusColors.draft}`}>
              {campaign.status}
            </span>
            {cohortSize !== null && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                <Users className="h-3 w-3" />
                {cohortSize}
              </span>
            )}
          </div>
          {campaign.description && (
            <p className="text-sm text-gray-500 mb-2">{campaign.description}</p>
          )}
          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Send className="h-3 w-3" />
              ManyChat Flow: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">{campaign.channel_config?.flow_ns || 'N/A'}</code>
            </span>
            {filterRules && (
              <>
                {filterRules.include_weeks?.length > 0 && (
                  <span className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    Incluye: {filterRules.include_weeks.join(', ')}
                  </span>
                )}
                {filterRules.exclude_weeks?.length > 0 && (
                  <span className="flex items-center gap-1">
                    <XCircle className="h-3 w-3 text-red-500" />
                    Excluye: {filterRules.exclude_weeks.join(', ')}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 ml-4">
            {isExecuting ? (
              <div className="flex items-center gap-2 text-sm text-emerald-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                {progress && `${progress.current}/${progress.total}`}
              </div>
            ) : (
              <>
                <button
                  onClick={handlePreview}
                  disabled={previewing}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Previsualizar cohort"
                >
                  {previewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => setEditing(true)}
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Editar campaña"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={onExecute}
                  className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                  title="Enviar campaña"
                >
                  <Play className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={loadHistory}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
              title="Ver historial"
            >
              {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              title="Eliminar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {showPreview && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-700">
              <Users className="h-4 w-4 inline mr-1" />
              {previewCount} clientes en este cohort
              {previewCount !== null && previewCount > 50 ? ' (mostrando 50)' : ''}
            </h4>
            <button onClick={() => setShowPreview(false)} className="text-xs text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>
          {previewCustomers.length > 0 && (
            <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr className="text-left text-gray-500">
                    <th className="px-3 py-2">Nombre</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Telefono</th>
                  </tr>
                </thead>
                <tbody>
                  {previewCustomers.map(c => (
                    <tr key={c.customer_id} className="border-t border-gray-100">
                      <td className="px-3 py-1.5 text-gray-800">{c.customer_name} {c.customer_lastname}</td>
                      <td className="px-3 py-1.5 text-gray-500">{c.customer_email}</td>
                      <td className="px-3 py-1.5 text-gray-500 font-mono">
                        {c.country_code ? `+${c.country_code.replace('+', '')}` : '+52'}{c.customer_phone}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showHistory && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          {executions.length === 0 ? (
            <p className="text-sm text-gray-400">Sin ejecuciones anteriores</p>
          ) : (
            <div className="space-y-2">
              {executions.map(exec => (
                <ExecutionRow key={exec.id} execution={exec} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ExecutionRow({ execution }: { execution: CrmExecution }) {
  const [showRecipients, setShowRecipients] = useState(false);
  const [recipients, setRecipients] = useState<any[]>([]);

  const toggleRecipients = async () => {
    if (!showRecipients) {
      const data = await crmService.getExecutionRecipients(execution.id);
      setRecipients(data);
    }
    setShowRecipients(!showRecipients);
  };

  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">
            {new Date(execution.started_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-3.5 w-3.5" /> {execution.successful}
          </span>
          <span className="flex items-center gap-1 text-red-600">
            <XCircle className="h-3.5 w-3.5" /> {execution.failed}
          </span>
          <span className="flex items-center gap-1 text-amber-600">
            <AlertTriangle className="h-3.5 w-3.5" /> {execution.not_found}
          </span>
          <span className="text-gray-400">Total: {execution.total_recipients}</span>
        </div>
        <button onClick={toggleRecipients} className="text-xs text-blue-600 hover:text-blue-800">
          {showRecipients ? 'Ocultar' : 'Ver detalle'}
        </button>
      </div>

      {showRecipients && recipients.length > 0 && (
        <div className="mt-3 max-h-60 overflow-y-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-200">
                <th className="pb-1 pr-3">Cliente</th>
                <th className="pb-1 pr-3">Teléfono</th>
                <th className="pb-1 pr-3">Estado</th>
                <th className="pb-1">Error</th>
              </tr>
            </thead>
            <tbody>
              {recipients.map(r => (
                <tr key={r.id} className="border-b border-gray-100">
                  <td className="py-1.5 pr-3 text-gray-700">{r.customer_name}</td>
                  <td className="py-1.5 pr-3 text-gray-500 font-mono">{r.customer_phone}</td>
                  <td className="py-1.5 pr-3">
                    <span className={`inline-flex items-center gap-1 ${
                      r.status === 'success' ? 'text-green-600' :
                      r.status === 'not_found' ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {r.status === 'success' && <CheckCircle className="h-3 w-3" />}
                      {r.status === 'not_found' && <AlertTriangle className="h-3 w-3" />}
                      {r.status === 'failed' && <XCircle className="h-3 w-3" />}
                      {r.status}
                    </span>
                  </td>
                  <td className="py-1.5 text-red-500 truncate max-w-[200px]">{r.error_message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ===================== CREATE CAMPAIGN FORM =====================

function CreateCampaignForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [flowNs, setFlowNs] = useState('');
  const [filterRules, setFilterRules] = useState<CohortFilterRules>({ include_weeks: [], exclude_weeks: [] });
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewCustomers, setPreviewCustomers] = useState<CohortCustomer[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const handlePreview = async () => {
    setPreviewing(true);
    try {
      const count = await crmService.countCohort(filterRules);
      setPreviewCount(count);
      if (count <= 50) {
        const customers = await crmService.resolveCohort(filterRules);
        setPreviewCustomers(customers);
      } else {
        const customers = await crmService.resolveCohort(filterRules);
        setPreviewCustomers(customers.slice(0, 50));
      }
      setShowPreview(true);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setPreviewing(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !flowNs.trim()) {
      alert('Nombre y Flow ID son requeridos');
      return;
    }
    if (filterRules.include_weeks.length === 0) {
      alert('Debes seleccionar al menos una semana para incluir');
      return;
    }
    setSaving(true);
    try {
      await crmService.createCampaign({
        name,
        description,
        channel: 'manychat',
        channel_config: { flow_ns: flowNs },
        inline_filter_rules: filterRules,
      });
      onCreated();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Nueva Campaña ManyChat</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la campaña</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            placeholder="Ej: Reactivación W45"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ManyChat Flow ID (flow_ns)</label>
          <input
            type="text"
            value={flowNs}
            onChange={(e) => setFlowNs(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            placeholder="content20250616151905_320176"
          />
          <p className="text-xs text-gray-400 mt-1">Encuéntralo en la URL del flow en ManyChat</p>
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción (opcional)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          placeholder="Ej: Enviar mensaje a clientes que no renovaron"
        />
      </div>

      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-800 mb-3">Segmentación por semanas</h4>
        <CohortBuilder filterRules={filterRules} onChange={setFilterRules} />
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handlePreview}
          disabled={previewing || filterRules.include_weeks.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium disabled:opacity-40"
        >
          {previewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
          Previsualizar
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim() || !flowNs.trim() || filterRules.include_weeks.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Crear Campaña
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm"
        >
          Cancelar
        </button>

        {previewCount !== null && (
          <span className="ml-auto text-sm text-gray-600">
            <Users className="h-4 w-4 inline mr-1" />
            {previewCount} clientes encontrados
          </span>
        )}
      </div>

      {showPreview && previewCustomers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Vista previa de destinatarios {previewCount && previewCount > 50 ? `(mostrando 50 de ${previewCount})` : ''}</h4>
          <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-left text-gray-500">
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Teléfono</th>
                </tr>
              </thead>
              <tbody>
                {previewCustomers.map(c => (
                  <tr key={c.customer_id} className="border-t border-gray-100">
                    <td className="px-3 py-1.5 text-gray-800">{c.customer_name} {c.customer_lastname}</td>
                    <td className="px-3 py-1.5 text-gray-500">{c.customer_email}</td>
                    <td className="px-3 py-1.5 text-gray-500 font-mono">
                      {c.country_code ? `+${c.country_code.replace('+', '')}` : '+52'}{c.customer_phone}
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
}

// ===================== EDIT CAMPAIGN FORM =====================

function EditCampaignForm({ campaign, onSaved, onCancel }: { campaign: CrmCampaign; onSaved: () => void; onCancel: () => void }) {
  const [name, setName] = useState(campaign.name);
  const [description, setDescription] = useState(campaign.description || '');
  const [flowNs, setFlowNs] = useState(campaign.channel_config?.flow_ns || '');
  const [filterRules, setFilterRules] = useState<CohortFilterRules>(
    campaign.inline_filter_rules || { include_weeks: [], exclude_weeks: [] }
  );
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewCustomers, setPreviewCustomers] = useState<CohortCustomer[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const handlePreview = async () => {
    setPreviewing(true);
    try {
      const count = await crmService.countCohort(filterRules);
      setPreviewCount(count);
      const customers = await crmService.resolveCohort(filterRules);
      setPreviewCustomers(customers.slice(0, 50));
      setShowPreview(true);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setPreviewing(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !flowNs.trim()) {
      alert('Nombre y Flow ID son requeridos');
      return;
    }
    if (filterRules.include_weeks.length === 0) {
      alert('Debes seleccionar al menos una semana para incluir');
      return;
    }
    setSaving(true);
    try {
      await crmService.updateCampaign(campaign.id, {
        name,
        description: description || undefined,
        channel_config: { flow_ns: flowNs },
        inline_filter_rules: filterRules,
      });
      onSaved();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border-2 border-blue-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Editar Campana</h3>
        <button onClick={onCancel} className="p-1 text-gray-400 hover:text-gray-600">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la campana</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ManyChat Flow ID (flow_ns)</label>
          <input
            type="text"
            value={flowNs}
            onChange={(e) => setFlowNs(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Descripcion (opcional)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-800 mb-3">Segmentacion por semanas</h4>
        <CohortBuilder filterRules={filterRules} onChange={setFilterRules} />
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handlePreview}
          disabled={previewing || filterRules.include_weeks.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium disabled:opacity-40"
        >
          {previewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
          Previsualizar
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim() || !flowNs.trim() || filterRules.include_weeks.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
          Guardar Cambios
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm"
        >
          Cancelar
        </button>

        {previewCount !== null && (
          <span className="ml-auto text-sm text-gray-600">
            <Users className="h-4 w-4 inline mr-1" />
            {previewCount} clientes encontrados
          </span>
        )}
      </div>

      {showPreview && previewCustomers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Vista previa de destinatarios {previewCount && previewCount > 50 ? `(mostrando 50 de ${previewCount})` : ''}</h4>
          <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-left text-gray-500">
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Telefono</th>
                </tr>
              </thead>
              <tbody>
                {previewCustomers.map(c => (
                  <tr key={c.customer_id} className="border-t border-gray-100">
                    <td className="px-3 py-1.5 text-gray-800">{c.customer_name} {c.customer_lastname}</td>
                    <td className="px-3 py-1.5 text-gray-500">{c.customer_email}</td>
                    <td className="px-3 py-1.5 text-gray-500 font-mono">
                      {c.country_code ? `+${c.country_code.replace('+', '')}` : '+52'}{c.customer_phone}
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
}

// ===================== COHORT BUILDER =====================

function CohortBuilder({ filterRules, onChange }: { filterRules: CohortFilterRules; onChange: (rules: CohortFilterRules) => void }) {
  const [weeks, setWeeks] = useState<WeekOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const allWeeks = await weekService.getWeeks();
        setWeeks(allWeeks.map(w => ({ week_id: w.week_id, week_name: w.week_name })));
      } catch (err) {
        console.error('Error loading weeks:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleWeek = (weekId: string, list: 'include_weeks' | 'exclude_weeks') => {
    const current = filterRules[list];
    const updated = current.includes(weekId)
      ? current.filter(w => w !== weekId)
      : [...current, weekId];
    onChange({ ...filterRules, [list]: updated });
  };

  if (loading) return <div className="text-sm text-gray-400">Cargando semanas...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-green-700 mb-2 uppercase tracking-wide">
          Incluir clientes con pedidos en (OR):
        </label>
        <div className="border border-gray-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-green-50/30">
          {weeks.length === 0 ? (
            <p className="text-xs text-gray-400">No hay semanas disponibles</p>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {weeks.map(w => (
                <label key={w.week_id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-green-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterRules.include_weeks.includes(w.week_id)}
                    onChange={() => toggleWeek(w.week_id, 'include_weeks')}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <span className="text-xs text-gray-700 truncate" title={w.week_name}>
                    {w.week_id}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        {filterRules.include_weeks.length > 0 && (
          <p className="mt-1 text-xs text-green-600">{filterRules.include_weeks.length} seleccionada(s)</p>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-red-700 mb-2 uppercase tracking-wide">
          Excluir clientes con pedidos en:
        </label>
        <div className="border border-gray-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-red-50/30">
          {weeks.length === 0 ? (
            <p className="text-xs text-gray-400">No hay semanas disponibles</p>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {weeks.map(w => (
                <label key={w.week_id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-red-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterRules.exclude_weeks.includes(w.week_id)}
                    onChange={() => toggleWeek(w.week_id, 'exclude_weeks')}
                    className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                  />
                  <span className="text-xs text-gray-700 truncate" title={w.week_name}>
                    {w.week_id}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        {filterRules.exclude_weeks.length > 0 && (
          <p className="mt-1 text-xs text-red-600">{filterRules.exclude_weeks.length} seleccionada(s)</p>
        )}
      </div>
    </div>
  );
}

// ===================== COHORTS TAB =====================

function CohortsTab({ canManage }: { canManage: boolean }) {
  const [cohorts, setCohorts] = useState<CrmCohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newFilterRules, setNewFilterRules] = useState<CohortFilterRules>({ include_weeks: [], exclude_weeks: [] });
  const [saving, setSaving] = useState(false);

  const loadCohorts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await crmService.getCohorts();
      setCohorts(data);
    } catch (err) {
      console.error('Error loading cohorts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCohorts(); }, [loadCohorts]);

  const handleSave = async () => {
    if (!newName.trim() || newFilterRules.include_weeks.length === 0) {
      alert('Nombre y al menos una semana de inclusión son requeridos');
      return;
    }
    setSaving(true);
    try {
      await crmService.createCohort(newName, newDescription, newFilterRules);
      setNewName('');
      setNewDescription('');
      setNewFilterRules({ include_weeks: [], exclude_weeks: [] });
      setShowCreate(false);
      await loadCohorts();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este cohort?')) return;
    try {
      await crmService.deleteCohort(id);
      await loadCohorts();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>;
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium text-sm"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cohort
        </button>
      )}

      {showCreate && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nuevo Cohort</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="Ej: Activos W41-W44 sin W45"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="Opcional"
              />
            </div>
          </div>
          <CohortBuilder filterRules={newFilterRules} onChange={setNewFilterRules} />
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={handleSave}
              disabled={saving || !newName.trim() || newFilterRules.include_weeks.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium disabled:opacity-40"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Guardar Cohort
            </button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {cohorts.length === 0 && !showCreate && (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
          <Users className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No hay cohorts guardados</p>
          <p className="text-sm text-gray-400 mt-1">Los cohorts son segmentos reutilizables de clientes</p>
        </div>
      )}

      <div className="grid gap-3">
        {cohorts.map(cohort => (
          <div key={cohort.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center justify-between">
            <div>
              <h4 className="font-medium text-gray-900">{cohort.name}</h4>
              {cohort.description && <p className="text-sm text-gray-500">{cohort.description}</p>}
              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                {cohort.filter_rules.include_weeks?.length > 0 && (
                  <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded">
                    Incluye: {cohort.filter_rules.include_weeks.join(', ')}
                  </span>
                )}
                {cohort.filter_rules.exclude_weeks?.length > 0 && (
                  <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded">
                    Excluye: {cohort.filter_rules.exclude_weeks.join(', ')}
                  </span>
                )}
              </div>
            </div>
            {canManage && (
              <button
                onClick={() => handleDelete(cohort.id)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
