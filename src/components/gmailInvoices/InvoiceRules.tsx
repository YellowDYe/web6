import React, { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit2, Trash2, Save, X, BookOpen, Ban, FolderOpen, RefreshCw, DollarSign } from 'lucide-react';
import { gmailInvoiceService } from '../../services/gmailInvoiceService';
import { GmailInvoiceRule, CreateGmailInvoiceRule } from '../../types/gmailConfig';
import { supabase } from '../../config/supabase';

const InvoiceRules: React.FC = () => {
  const [rules, setRules] = useState<GmailInvoiceRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateGmailInvoiceRule & { exchange_rate_str: string }>({
    rule_name: '',
    sender_email_pattern: '',
    subject_pattern: '',
    rule_action: 'classify',
    expense_concept_id: '',
    supplier_id: '',
    bank_account_id: '',
    exchange_rate: undefined,
    exchange_rate_str: '',
    is_active: true,
  });
  const [fetchingRate, setFetchingRate] = useState(false);
  const [concepts, setConcepts] = useState<{ expense_concept_id: string; expense_concept_name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [bankAccounts, setBankAccounts] = useState<{ account_id: string; account_name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadRules();
    loadDropdownData();
  }, []);

  const loadRules = async () => {
    try {
      setLoading(true);
      const data = await gmailInvoiceService.getRules();
      setRules(data);
    } catch (err) {
      console.error('Error loading rules:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdownData = async () => {
    const [conceptsRes, suppliersRes, accountsRes] = await Promise.all([
      supabase.from('expense_concepts').select('expense_concept_id, expense_concept_name').order('expense_concept_name'),
      supabase.from('suppliers').select('supplier_id, supplier_name').eq('is_active', true).order('supplier_name'),
      supabase.from('bank_accounts').select('account_id, account_name').order('account_name'),
    ]);
    setConcepts(conceptsRes.data || []);
    setSuppliers(suppliersRes.data || []);
    setBankAccounts(accountsRes.data || []);
  };

  const resetForm = () => {
    setForm({
      rule_name: '',
      sender_email_pattern: '',
      subject_pattern: '',
      rule_action: 'classify',
      expense_concept_id: '',
      supplier_id: '',
      bank_account_id: '',
      exchange_rate: undefined,
      exchange_rate_str: '',
      is_active: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (rule: GmailInvoiceRule) => {
    setForm({
      rule_name: rule.rule_name,
      sender_email_pattern: rule.sender_email_pattern,
      subject_pattern: rule.subject_pattern || '',
      rule_action: rule.rule_action || 'classify',
      expense_concept_id: rule.expense_concept_id || '',
      supplier_id: rule.supplier_id || '',
      bank_account_id: rule.bank_account_id || '',
      exchange_rate: rule.exchange_rate || undefined,
      exchange_rate_str: rule.exchange_rate ? String(rule.exchange_rate) : '',
      is_active: rule.is_active,
    });
    setEditingId(rule.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.rule_name || !form.sender_email_pattern) return;
    setSaving(true);
    try {
      const isDiscard = form.rule_action === 'discard';
      const exchangeRate = form.exchange_rate_str ? parseFloat(form.exchange_rate_str) : null;
      if (editingId) {
        await gmailInvoiceService.updateRule(editingId, {
          rule_name: form.rule_name,
          sender_email_pattern: form.sender_email_pattern,
          subject_pattern: form.subject_pattern || null,
          rule_action: form.rule_action || 'classify',
          expense_concept_id: isDiscard ? null : (form.expense_concept_id || null),
          supplier_id: isDiscard ? null : (form.supplier_id || null),
          bank_account_id: isDiscard ? null : (form.bank_account_id || null),
          exchange_rate: isDiscard ? null : (exchangeRate && exchangeRate > 0 ? exchangeRate : null),
          is_active: form.is_active,
        });
      } else {
        const createPayload: CreateGmailInvoiceRule = {
          rule_name: form.rule_name,
          sender_email_pattern: form.sender_email_pattern,
          subject_pattern: form.subject_pattern || undefined,
          rule_action: form.rule_action || 'classify',
          is_active: form.is_active,
        };
        if (!isDiscard) {
          createPayload.expense_concept_id = form.expense_concept_id || undefined;
          createPayload.supplier_id = form.supplier_id || undefined;
          createPayload.bank_account_id = form.bank_account_id || undefined;
          if (exchangeRate && exchangeRate > 0) createPayload.exchange_rate = exchangeRate;
        }
        await gmailInvoiceService.createRule(createPayload);
      }
      resetForm();
      loadRules();
    } catch (err) {
      console.error('Error saving rule:', err);
    } finally {
      setSaving(false);
    }
  };

  const fetchCurrentRate = async () => {
    setFetchingRate(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/exchange-rate`;
      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.rate) {
          setForm(prev => ({ ...prev, exchange_rate_str: String(data.rate), exchange_rate: data.rate }));
        }
      }
    } catch (err) {
      console.error('Error fetching exchange rate:', err);
    } finally {
      setFetchingRate(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await gmailInvoiceService.deleteRule(id);
      setRules(prev => prev.filter(r => r.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting rule:', err);
    }
  };

  const handleToggleActive = async (rule: GmailInvoiceRule) => {
    try {
      await gmailInvoiceService.updateRule(rule.id, { is_active: !rule.is_active });
      setRules(prev => prev.map(r => r.id === rule.id ? { ...r, is_active: !r.is_active } : r));
    } catch (err) {
      console.error('Error toggling rule:', err);
    }
  };

  const isDiscard = form.rule_action === 'discard';

  return (
    <div className="space-y-5">
      {/* Description */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <p>
          Las reglas permiten pre-clasificar o descartar automaticamente los emails entrantes. Las reglas de <strong>clasificacion</strong> rellenan
          concepto, proveedor y cuenta bancaria al revisar la factura. Las reglas de <strong>descarte</strong> rechazan automaticamente
          los emails que coincidan, evitando que aparezcan como pendientes.
        </p>
        <p className="mt-1.5 text-blue-600">
          Usa <code className="bg-blue-100 px-1 rounded">*</code> como comodin. Ejemplo: <code className="bg-blue-100 px-1 rounded">*@telmex.com</code>
        </p>
      </div>

      {/* Add button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva Regla
        </button>
      )}

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">
            {editingId ? 'Editar Regla' : 'Nueva Regla'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre de la regla *</label>
              <input
                type="text"
                value={form.rule_name}
                onChange={e => setForm({ ...form, rule_name: e.target.value })}
                placeholder="Ej: Facturas Telmex"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Patron de email remitente *</label>
              <input
                type="text"
                value={form.sender_email_pattern}
                onChange={e => setForm({ ...form, sender_email_pattern: e.target.value })}
                placeholder="Ej: *@telmex.com"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Patron de asunto (opcional)</label>
              <input
                type="text"
                value={form.subject_pattern || ''}
                onChange={e => setForm({ ...form, subject_pattern: e.target.value })}
                placeholder="Ej: *factura*"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              />
            </div>

            {/* Rule Action Selector */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Accion de la regla</label>
              <div className="flex rounded-lg border border-gray-300 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, rule_action: 'classify' })}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                    !isDiscard
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Clasificar
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, rule_action: 'discard' })}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                    isDiscard
                      ? 'bg-red-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  Descartar
                </button>
              </div>
            </div>

            {/* Classification fields - hidden when discard */}
            {!isDiscard && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Concepto de gasto</label>
                  <select
                    value={form.expense_concept_id || ''}
                    onChange={e => setForm({ ...form, expense_concept_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  >
                    <option value="">Sin asignar</option>
                    {concepts.map(c => (
                      <option key={c.expense_concept_id} value={c.expense_concept_id}>{c.expense_concept_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Proveedor</label>
                  <select
                    value={form.supplier_id || ''}
                    onChange={e => setForm({ ...form, supplier_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  >
                    <option value="">Sin asignar</option>
                    {suppliers.map(s => (
                      <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Cuenta bancaria</label>
                  <select
                    value={form.bank_account_id || ''}
                    onChange={e => setForm({ ...form, bank_account_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  >
                    <option value="">Sin asignar</option>
                    {bankAccounts.map(a => (
                      <option key={a.account_id} value={a.account_id}>{a.account_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tipo de cambio USD → MXN</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={form.exchange_rate_str}
                      onChange={e => setForm({ ...form, exchange_rate_str: e.target.value, exchange_rate: e.target.value ? parseFloat(e.target.value) : undefined })}
                      placeholder="Ej: 17.35"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={fetchCurrentRate}
                      disabled={fetchingRate}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors disabled:opacity-50"
                      title="Obtener tipo de cambio actual"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${fetchingRate ? 'animate-spin' : ''}`} />
                      Actual
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Si se indica, los montos en USD se convertiran a MXN automaticamente</p>
                </div>
              </>
            )}
          </div>

          {/* Discard notice */}
          {isDiscard && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 flex items-start gap-2">
              <Ban className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>Los emails que coincidan con esta regla seran rechazados automaticamente durante la sincronizacion y no apareceran en la bandeja de pendientes.</p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving || !form.rule_name || !form.sender_email_pattern}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Guardar'}
            </button>
            <button
              onClick={resetForm}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Rules List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        </div>
      ) : rules.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No hay reglas configuradas</p>
          <p className="text-gray-400 text-xs mt-1">
            Crea reglas para clasificar o descartar automaticamente emails
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map(rule => (
            <div
              key={rule.id}
              className={`bg-white rounded-xl border p-4 transition-colors ${
                !rule.is_active ? 'border-gray-100 opacity-60' :
                rule.rule_action === 'discard' ? 'border-red-200' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-gray-900">{rule.rule_name}</h4>
                    {rule.rule_action === 'discard' && (
                      <span className="inline-flex items-center gap-1 text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-medium">
                        <Ban className="w-3 h-3" />
                        Descarte
                      </span>
                    )}
                    {!rule.is_active && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Inactiva</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Email: <code className="bg-gray-100 px-1 rounded">{rule.sender_email_pattern}</code>
                    {rule.subject_pattern && (
                      <> | Asunto: <code className="bg-gray-100 px-1 rounded">{rule.subject_pattern}</code></>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {rule.rule_action !== 'discard' && rule.expense_concept_id && (
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                        Concepto: {concepts.find(c => c.expense_concept_id === rule.expense_concept_id)?.expense_concept_name || rule.expense_concept_id}
                      </span>
                    )}
                    {rule.rule_action !== 'discard' && rule.supplier_id && (
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">
                        Proveedor: {suppliers.find(s => s.supplier_id === rule.supplier_id)?.supplier_name || rule.supplier_id}
                      </span>
                    )}
                    {rule.rule_action !== 'discard' && rule.bank_account_id && (
                      <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                        Cuenta: {bankAccounts.find(a => a.account_id === rule.bank_account_id)?.account_name || rule.bank_account_id}
                      </span>
                    )}
                    {rule.rule_action !== 'discard' && rule.exchange_rate && (
                      <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        TC: {rule.exchange_rate}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleActive(rule)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      rule.is_active
                        ? 'text-green-600 hover:bg-green-50'
                        : 'text-gray-400 hover:bg-gray-100'
                    }`}
                    title={rule.is_active ? 'Desactivar' : 'Activar'}
                  >
                    <div className={`w-8 h-4 rounded-full relative transition-colors ${
                      rule.is_active ? 'bg-green-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                        rule.is_active ? 'right-0.5' : 'left-0.5'
                      }`} />
                    </div>
                  </button>
                  <button
                    onClick={() => handleEdit(rule)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {deleteConfirm === rule.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDelete(rule.id)}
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
                      onClick={() => setDeleteConfirm(rule.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default InvoiceRules;
