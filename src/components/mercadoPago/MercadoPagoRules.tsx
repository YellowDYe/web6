import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, X, Loader as Loader2, CircleCheck as CheckCircle, CircleAlert as AlertCircle, Zap } from 'lucide-react';
import { MercadoPagoRule, MercadoPagoRuleForm, mercadoPagoMovementService } from '../../services/mercadoPagoMovementService';
import { supabase } from '../../config/supabase';

const PAYMENT_TYPES = [
  { value: '', label: 'Cualquiera' },
  { value: 'withdrawal', label: 'Retiro' },
  { value: 'transfer', label: 'Transferencia' },
  { value: 'fee', label: 'Comision' },
  { value: 'sale', label: 'Venta' },
  { value: 'refund', label: 'Reembolso' },
  { value: 'other', label: 'Otro' },
];

const MercadoPagoRules: React.FC = () => {
  const [rules, setRules] = useState<MercadoPagoRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRule, setEditingRule] = useState<MercadoPagoRule | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [applyingRules, setApplyingRules] = useState(false);

  const [concepts, setConcepts] = useState<{ expense_concept_id: string; expense_concept_name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [bankAccounts, setBankAccounts] = useState<{ account_id: string; account_name: string }[]>([]);

  const emptyForm: MercadoPagoRuleForm = {
    rule_name: '',
    description_pattern: '',
    payment_type_pattern: null,
    amount_filter: null,
    rule_action: 'classify',
    expense_concept_id: null,
    supplier_id: null,
    bank_account_id: null,
    is_active: true,
  };
  const [form, setForm] = useState<MercadoPagoRuleForm>(emptyForm);

  useEffect(() => {
    loadRules();
    loadDropdownData();
  }, []);

  const loadRules = async () => {
    try {
      setLoading(true);
      const data = await mercadoPagoMovementService.getRules();
      setRules(data);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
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

  const handleSaveRule = async () => {
    if (!form.rule_name.trim()) {
      setMessage({ type: 'error', text: 'Ingresa un nombre para la regla' });
      return;
    }
    if (!form.description_pattern.trim() && !form.payment_type_pattern && form.amount_filter === null) {
      setMessage({ type: 'error', text: 'Define al menos un patron de coincidencia' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      if (editingRule) {
        await mercadoPagoMovementService.updateRule(editingRule.id, form);
      } else {
        await mercadoPagoMovementService.createRule(form);
      }
      await loadRules();
      setShowForm(false);
      setEditingRule(null);
      setForm(emptyForm);
      setMessage({ type: 'success', text: editingRule ? 'Regla actualizada' : 'Regla creada' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rule: MercadoPagoRule) => {
    setEditingRule(rule);
    setForm({
      rule_name: rule.rule_name,
      description_pattern: rule.description_pattern,
      payment_type_pattern: rule.payment_type_pattern,
      amount_filter: rule.amount_filter,
      rule_action: rule.rule_action,
      expense_concept_id: rule.expense_concept_id,
      supplier_id: rule.supplier_id,
      bank_account_id: rule.bank_account_id,
      is_active: rule.is_active,
    });
    setShowForm(true);
  };

  const handleDelete = async (rule: MercadoPagoRule) => {
    if (!confirm(`Eliminar regla "${rule.rule_name}"?`)) return;
    try {
      await mercadoPagoMovementService.deleteRule(rule.id);
      await loadRules();
      setMessage({ type: 'success', text: 'Regla eliminada' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleApplyRules = async () => {
    setApplyingRules(true);
    setMessage(null);
    try {
      const result = await mercadoPagoMovementService.applyRulesToMovements();
      setMessage({
        type: 'success',
        text: `Reglas aplicadas: ${result.matched} clasificados, ${result.discarded} descartados`,
      });
      setTimeout(() => setMessage(null), 4000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setApplyingRules(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingRule(null);
    setForm(emptyForm);
  };

  return (
    <div className="space-y-4">
      {/* Actions bar */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-700">Reglas de Clasificacion ({rules.length})</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={handleApplyRules}
            disabled={applyingRules}
            className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-cyan-700 border border-cyan-300 rounded-lg hover:bg-cyan-50 transition-colors disabled:opacity-50"
          >
            {applyingRules ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 mr-1.5" />}
            Aplicar Reglas
          </button>
          {!showForm && (
            <button
              onClick={() => { setShowForm(true); setEditingRule(null); setForm(emptyForm); }}
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Nueva Regla
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm ${
          message.type === 'success' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-700 bg-red-50 border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre de la regla *</label>
              <input
                type="text"
                value={form.rule_name}
                onChange={(e) => setForm({ ...form, rule_name: e.target.value })}
                placeholder="Ej: Comisiones MP"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Accion</label>
              <select
                value={form.rule_action}
                onChange={(e) => setForm({ ...form, rule_action: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              >
                <option value="classify">Clasificar (pre-llenar datos)</option>
                <option value="discard">Descartar (rechazar automaticamente)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Patron en descripcion</label>
              <input
                type="text"
                value={form.description_pattern}
                onChange={(e) => setForm({ ...form, description_pattern: e.target.value })}
                placeholder="Ej: Facebk, Uber, comision"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
              <p className="text-[11px] text-gray-400 mt-0.5">Coincidencia parcial</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tipo de movimiento</label>
              <select
                value={form.payment_type_pattern || ''}
                onChange={(e) => setForm({ ...form, payment_type_pattern: e.target.value || null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              >
                {PAYMENT_TYPES.map(pt => (
                  <option key={pt.value} value={pt.value}>{pt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto exacto</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount_filter ?? ''}
                onChange={(e) => setForm({ ...form, amount_filter: e.target.value ? parseFloat(e.target.value) : null })}
                placeholder="Ej: 500.00"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
              <p className="text-[11px] text-gray-400 mt-0.5">Coincide por valor absoluto</p>
            </div>
          </div>

          {form.rule_action === 'classify' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-200">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Concepto</label>
                <select
                  value={form.expense_concept_id || ''}
                  onChange={(e) => setForm({ ...form, expense_concept_id: e.target.value || null })}
                  className="w-full px-2 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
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
                  onChange={(e) => setForm({ ...form, supplier_id: e.target.value || null })}
                  className="w-full px-2 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
                >
                  <option value="">Sin asignar</option>
                  {suppliers.map(s => (
                    <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Cuenta Bancaria</label>
                <select
                  value={form.bank_account_id || ''}
                  onChange={(e) => setForm({ ...form, bank_account_id: e.target.value || null })}
                  className="w-full px-2 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
                >
                  <option value="">Sin asignar</option>
                  {bankAccounts.map(a => (
                    <option key={a.account_id} value={a.account_id}>{a.account_name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button onClick={handleCancel} className="px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors">
              <X className="w-3.5 h-3.5 inline-block mr-1" />Cancelar
            </button>
            <button
              onClick={handleSaveRule}
              disabled={saving}
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              {editingRule ? 'Actualizar' : 'Guardar'}
            </button>
          </div>
        </div>
      )}

      {/* Rules list */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-600" />
        </div>
      ) : rules.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">
          No hay reglas configuradas. Crea una para automatizar la clasificacion.
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map(rule => (
            <div key={rule.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-gray-900">{rule.rule_name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${
                    rule.rule_action === 'discard' ? 'bg-red-100 text-red-700' : 'bg-cyan-100 text-cyan-700'
                  }`}>
                    {rule.rule_action === 'discard' ? 'Descartar' : 'Clasificar'}
                  </span>
                  {!rule.is_active && (
                    <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">Inactiva</span>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                  {rule.description_pattern && <span>Descripcion: &quot;{rule.description_pattern}&quot;</span>}
                  {rule.payment_type_pattern && <span>Tipo: {rule.payment_type_pattern}</span>}
                  {rule.amount_filter !== null && rule.amount_filter !== undefined && (
                    <span>Monto: ${rule.amount_filter.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 ml-3">
                <button
                  onClick={() => handleEdit(rule)}
                  className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(rule)}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MercadoPagoRules;
