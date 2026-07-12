import React, { useState, useEffect } from 'react';
import { X, CircleAlert as AlertCircle, CircleCheck as CheckCircle, DollarSign, Loader as Loader2, RefreshCw } from 'lucide-react';
import { MercadoPagoMovement, MercadoPagoRule, mercadoPagoMovementService } from '../../services/mercadoPagoMovementService';
import { expenseService } from '../../services/expenseService';
import { supabase } from '../../config/supabase';

interface Props {
  movement: MercadoPagoMovement;
  onClose: () => void;
  onCreated: (expenseId: string) => void;
}

const MercadoPagoExpenseModal: React.FC<Props> = ({ movement, onClose, onCreated }) => {
  const [form, setForm] = useState({
    expense_name: '',
    expense_date: '',
    expense_concept_id: '',
    supplier_id: '',
    bank_account_id: '',
    expense_subtotal: 0,
    expense_isr: 0,
    expense_iva: 0,
    expense_total: 0,
    expense_invoice: '',
  });
  const [concepts, setConcepts] = useState<{ expense_concept_id: string; expense_concept_name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [bankAccounts, setBankAccounts] = useState<{ account_id: string; account_name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchedRule, setMatchedRule] = useState<MercadoPagoRule | null>(null);

  const [convertEnabled, setConvertEnabled] = useState(false);
  const [exchangeRate, setExchangeRate] = useState('');
  const [fetchingRate, setFetchingRate] = useState(false);
  const [originalAmount, setOriginalAmount] = useState<number>(0);

  const isUSD = movement.currency === 'USD';

  useEffect(() => {
    loadDropdownData();
    prefillForm();
  }, [movement]);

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

  const prefillForm = async () => {
    const dateStr = movement.date_created ? movement.date_created.split('T')[0] : '';
    const amount = Math.abs(movement.transaction_amount);
    setOriginalAmount(amount);

    if (isUSD) {
      setConvertEnabled(true);
    }

    let conceptId = '';
    let supplierId = '';
    let bankAccountId = '';

    if (movement.matched_rule_id) {
      try {
        const rules = await mercadoPagoMovementService.getRules();
        const rule = rules.find(r => r.id === movement.matched_rule_id);
        if (rule) {
          setMatchedRule(rule);
          conceptId = rule.expense_concept_id || '';
          supplierId = rule.supplier_id || '';
          bankAccountId = rule.bank_account_id || '';
        }
      } catch { /* ignore */ }
    }

    setForm({
      expense_name: movement.description || `Movimiento MP - ${movement.movement_id}`,
      expense_date: dateStr,
      expense_concept_id: conceptId,
      supplier_id: supplierId,
      bank_account_id: bankAccountId,
      expense_subtotal: amount,
      expense_isr: 0,
      expense_iva: 0,
      expense_total: amount,
      expense_invoice: movement.mp_payment_id,
    });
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
          setExchangeRate(String(data.rate));
          applyExchangeRate(data.rate);
        }
      }
    } catch (err) {
      console.error('Error fetching exchange rate:', err);
    } finally {
      setFetchingRate(false);
    }
  };

  const applyExchangeRate = (rate: number) => {
    if (rate <= 0) return;
    const convertedSubtotal = Math.round(originalAmount * rate * 100) / 100;
    setForm(prev => ({
      ...prev,
      expense_subtotal: convertedSubtotal,
      expense_total: convertedSubtotal + prev.expense_iva + prev.expense_isr,
    }));
  };

  const handleExchangeRateChange = (value: string) => {
    setExchangeRate(value);
    const rate = parseFloat(value);
    if (rate > 0) {
      applyExchangeRate(rate);
    }
  };

  const handleToggleConvert = (enabled: boolean) => {
    setConvertEnabled(enabled);
    if (!enabled) {
      setExchangeRate('');
      setForm(prev => ({
        ...prev,
        expense_subtotal: originalAmount,
        expense_total: originalAmount + prev.expense_iva + prev.expense_isr,
      }));
    }
  };

  const handleSave = async () => {
    if (!form.expense_concept_id) {
      setError('Selecciona un concepto de gasto');
      return;
    }
    if (form.expense_total <= 0) {
      setError('El total debe ser mayor a 0');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const expense = await expenseService.createExpense({
        expense_name: form.expense_name,
        expense_date: form.expense_date,
        expense_concept_id: form.expense_concept_id,
        supplier_id: form.supplier_id || null,
        bank_account_id: form.bank_account_id || 'BA1',
        expense_subtotal: form.expense_subtotal,
        expense_isr: form.expense_isr,
        expense_iva: form.expense_iva,
        expense_total: form.expense_total,
        expense_invoice: form.expense_invoice,
      });

      await mercadoPagoMovementService.approveMovement(movement.id, expense.expense_id);
      onCreated(expense.expense_id);
    } catch (err: any) {
      setError(err.message || 'Error al crear el gasto');
    } finally {
      setSaving(false);
    }
  };

  const getPaymentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      withdrawal: 'Retiro',
      transfer: 'Transferencia',
      fee: 'Comision',
      sale: 'Venta',
      refund: 'Reembolso',
      other: 'Otro',
    };
    return labels[type] || type;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-cyan-50 to-white">
          <div className="flex items-center gap-3">
            <div className="bg-cyan-100 p-2 rounded-lg">
              <DollarSign className="w-5 h-5 text-cyan-700" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Crear Gasto</h3>
              <p className="text-xs text-gray-500">{movement.movement_id} - {getPaymentTypeLabel(movement.payment_type)}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Movement Info */}
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-500">Monto:</span>
              <span className="ml-1 font-semibold">
                ${Math.abs(movement.transaction_amount).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </span>
              {movement.currency && movement.currency !== 'MXN' && (
                <span className="ml-1 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                  {movement.currency}
                </span>
              )}
            </div>
            <div>
              <span className="text-gray-500">Comision MP:</span>
              <span className="ml-1 font-semibold text-red-600">${movement.fee_amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
            </div>
            <div>
              <span className="text-gray-500">Fecha:</span>
              <span className="ml-1">{new Date(movement.date_created).toLocaleDateString('es-MX')}</span>
            </div>
            <div>
              <span className="text-gray-500">Metodo:</span>
              <span className="ml-1">{movement.payment_method}</span>
            </div>
          </div>
          {matchedRule && (
            <div className="mt-2 text-xs text-cyan-700 bg-cyan-50 px-2 py-1 rounded border border-cyan-200">
              Regla aplicada: <span className="font-medium">{matchedRule.rule_name}</span>
            </div>
          )}
        </div>

        {/* Form */}
        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Gasto</label>
            <input
              type="text"
              value={form.expense_name}
              onChange={(e) => setForm({ ...form, expense_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
              <input
                type="date"
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Factura/Referencia</label>
              <input
                type="text"
                value={form.expense_invoice}
                onChange={(e) => setForm({ ...form, expense_invoice: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Concepto de Gasto *</label>
            <select
              value={form.expense_concept_id}
              onChange={(e) => setForm({ ...form, expense_concept_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none bg-white"
            >
              <option value="">Seleccionar concepto...</option>
              {concepts.map(c => (
                <option key={c.expense_concept_id} value={c.expense_concept_id}>{c.expense_concept_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Proveedor</label>
            <select
              value={form.supplier_id}
              onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none bg-white"
            >
              <option value="">Sin proveedor</option>
              {suppliers.map(s => (
                <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cuenta Bancaria</label>
            <select
              value={form.bank_account_id}
              onChange={(e) => setForm({ ...form, bank_account_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none bg-white"
            >
              <option value="">Seleccionar cuenta...</option>
              {bankAccounts.map(a => (
                <option key={a.account_id} value={a.account_id}>{a.account_name}</option>
              ))}
            </select>
          </div>

          {/* Exchange Rate Conversion */}
          <div className={`rounded-lg border p-3 transition-colors ${convertEnabled ? 'bg-teal-50 border-teal-200' : 'bg-gray-50 border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className={`w-4 h-4 ${convertEnabled ? 'text-teal-700' : 'text-gray-400'}`} />
                <span className={`text-xs font-semibold ${convertEnabled ? 'text-teal-800' : 'text-gray-600'}`}>
                  Convertir de USD a MXN
                </span>
                {isUSD && (
                  <span className="text-[10px] bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded font-medium">USD detectado</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleToggleConvert(!convertEnabled)}
                className="relative"
              >
                <div className={`w-9 h-5 rounded-full transition-colors ${convertEnabled ? 'bg-teal-500' : 'bg-gray-300'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${convertEnabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </div>
              </button>
            </div>

            {convertEnabled && (
              <div className="mt-3 space-y-2">
                <p className="text-[11px] text-teal-700">
                  Monto original: ${originalAmount.toFixed(2)} USD
                </p>
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-medium text-teal-700 mb-0.5">Tipo de cambio USD &rarr; MXN</label>
                    <input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={exchangeRate}
                      onChange={e => handleExchangeRateChange(e.target.value)}
                      placeholder="Ej: 17.35"
                      className="w-full px-2.5 py-1.5 text-sm border border-teal-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={fetchCurrentRate}
                    disabled={fetchingRate}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-700 bg-white border border-teal-300 rounded-lg hover:bg-teal-100 transition-colors disabled:opacity-50"
                    title="Obtener tipo de cambio actual de Banxico"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingRate ? 'animate-spin' : ''}`} />
                    Obtener
                  </button>
                </div>
                {exchangeRate && parseFloat(exchangeRate) > 0 && (
                  <p className="text-[11px] text-teal-600 font-medium">
                    ${originalAmount.toFixed(2)} USD x {exchangeRate} = ${(originalAmount * parseFloat(exchangeRate)).toFixed(2)} MXN
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subtotal</label>
              <input
                type="number"
                step="0.01"
                value={form.expense_subtotal}
                onChange={(e) => {
                  const subtotal = parseFloat(e.target.value) || 0;
                  setForm({ ...form, expense_subtotal: subtotal, expense_total: subtotal + form.expense_iva + form.expense_isr });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IVA</label>
              <input
                type="number"
                step="0.01"
                value={form.expense_iva}
                onChange={(e) => {
                  const iva = parseFloat(e.target.value) || 0;
                  setForm({ ...form, expense_iva: iva, expense_total: form.expense_subtotal + iva + form.expense_isr });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ISR</label>
              <input
                type="number"
                step="0.01"
                value={form.expense_isr}
                onChange={(e) => {
                  const isr = parseFloat(e.target.value) || 0;
                  setForm({ ...form, expense_isr: isr, expense_total: form.expense_subtotal + form.expense_iva + isr });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total</label>
              <input
                type="number"
                step="0.01"
                value={form.expense_total}
                onChange={(e) => setForm({ ...form, expense_total: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold bg-gray-50 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-6 mb-3 flex items-center gap-2 text-red-700 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 text-sm font-medium transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Crear Gasto
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MercadoPagoExpenseModal;
