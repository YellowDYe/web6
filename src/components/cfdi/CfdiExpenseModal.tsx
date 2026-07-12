import React, { useState, useEffect } from 'react';
import { X, CircleAlert as AlertCircle, CircleCheck as CheckCircle, DollarSign, RefreshCw, Loader as Loader2 } from 'lucide-react';
import { SatCfdi, satDescargaService } from '../../services/satDescargaService';
import { expenseService } from '../../services/expenseService';
import { supabase } from '../../config/supabase';
import { parseCfdiXmlTaxes, CfdiParsedData } from '../../utils/cfdiXmlParser';

interface CfdiExpenseModalProps {
  cfdi: SatCfdi;
  onClose: () => void;
  onCreated: (expenseId: string) => void;
}

const CfdiExpenseModal: React.FC<CfdiExpenseModalProps> = ({ cfdi, onClose, onCreated }) => {
  const [form, setForm] = useState({
    expense_name: '',
    expense_date: '',
    payment_date: '',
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
  const [parsingXml, setParsingXml] = useState(false);
  const [parsedTaxes, setParsedTaxes] = useState<CfdiParsedData | null>(null);

  const [convertEnabled, setConvertEnabled] = useState(false);
  const [exchangeRate, setExchangeRate] = useState('');
  const [fetchingRate, setFetchingRate] = useState(false);
  const [originalAmounts, setOriginalAmounts] = useState<{ subtotal: number; iva: number; isr: number; total: number } | null>(null);

  useEffect(() => {
    loadDropdownData();
    parseXmlAndPrefill();
  }, [cfdi]);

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

  const parseXmlAndPrefill = async () => {
    const dateStr = cfdi.fecha_emision ? cfdi.fecha_emision.split('T')[0] : '';

    // Set basic form values immediately
    setForm(prev => ({
      ...prev,
      expense_name: cfdi.nombre_emisor || cfdi.rfc_emisor || '',
      expense_date: dateStr,
      payment_date: dateStr,
      expense_invoice: cfdi.uuid_cfdi || '',
    }));

    if (!cfdi.xml_storage_path) return;

    setParsingXml(true);
    try {
      const xmlContent = await satDescargaService.getXmlContent(cfdi.xml_storage_path);
      const parsed = parseCfdiXmlTaxes(xmlContent);
      setParsedTaxes(parsed);

      const iva = parsed.iva_trasladado || 0;
      const isr = parsed.isr_retenido || 0;
      const subtotal = parsed.subtotal;
      const total = subtotal + iva + isr;
      const isUSD = cfdi.moneda === 'USD';

      setForm(prev => ({
        ...prev,
        expense_subtotal: subtotal,
        expense_isr: isr,
        expense_iva: iva,
        expense_total: total,
      }));

      if (isUSD) {
        setConvertEnabled(true);
        setOriginalAmounts({ subtotal, iva, isr, total });
      }

      // Backfill DB if tax columns are empty
      if (cfdi.iva_trasladado == null) {
        supabase.from('sat_cfdis').update({
          subtotal: parsed.subtotal,
          total: parsed.total,
          iva_trasladado: parsed.iva_trasladado,
          isr_retenido: parsed.isr_retenido,
          iva_retenido: parsed.iva_retenido,
          ieps_trasladado: parsed.ieps_trasladado,
        }).eq('id', cfdi.id).then(() => {});
      }
    } catch (err) {
      console.error('Error parsing XML:', err);
      // Fallback to DB values
      const iva = cfdi.iva_trasladado ?? (cfdi.total && cfdi.subtotal ? Math.round((cfdi.total - cfdi.subtotal) * 100) / 100 : 0);
      const isr = cfdi.isr_retenido || 0;
      const subtotal = cfdi.subtotal || 0;
      setForm(prev => ({
        ...prev,
        expense_subtotal: subtotal,
        expense_isr: isr,
        expense_iva: iva,
        expense_total: subtotal + iva + isr,
      }));
    } finally {
      setParsingXml(false);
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

  const applyExchangeRate = (rate: number, amounts?: { subtotal: number; iva: number; isr: number; total: number }) => {
    const src = amounts || originalAmounts;
    if (!src || rate <= 0) return;
    const subtotal = Math.round(src.subtotal * rate * 100) / 100;
    const iva = Math.round(src.iva * rate * 100) / 100;
    const isr = Math.round(src.isr * rate * 100) / 100;
    setForm(prev => ({
      ...prev,
      expense_subtotal: subtotal,
      expense_iva: iva,
      expense_isr: isr,
      expense_total: subtotal + iva + isr,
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
    if (enabled) {
      setOriginalAmounts({
        subtotal: form.expense_subtotal,
        iva: form.expense_iva,
        isr: form.expense_isr,
        total: form.expense_subtotal + form.expense_iva + form.expense_isr,
      });
    } else {
      if (originalAmounts) {
        setForm(prev => ({
          ...prev,
          expense_subtotal: originalAmounts.subtotal,
          expense_iva: originalAmounts.iva,
          expense_isr: originalAmounts.isr,
          expense_total: originalAmounts.subtotal + originalAmounts.iva + originalAmounts.isr,
        }));
      }
      setExchangeRate('');
      setOriginalAmounts(null);
    }
  };

  const handleCreate = async () => {
    if (!form.expense_name || !form.expense_date || !form.expense_total) {
      setError('Nombre, fecha y total son requeridos');
      return;
    }
    if (!form.expense_concept_id) {
      setError('Selecciona un concepto de gasto');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const expense = await expenseService.createExpense({
        expense_name: form.expense_name,
        expense_date: form.payment_date || form.expense_date,
        expense_concept_id: form.expense_concept_id,
        supplier_id: form.supplier_id || null,
        bank_account_id: form.bank_account_id || 'BA1',
        expense_subtotal: form.expense_subtotal,
        expense_isr: form.expense_isr,
        expense_iva: form.expense_iva,
        expense_total: form.expense_total,
        expense_invoice: form.expense_invoice || undefined,
      });

      await supabase
        .from('sat_cfdis')
        .update({ expense_id: expense.expense_id })
        .eq('id', cfdi.id);

      onCreated(expense.expense_id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear el gasto';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Crear Gasto desde CFDI</h2>
            <p className="text-xs text-gray-500 font-mono mt-0.5">{cfdi.uuid_cfdi}</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {/* CFDI Summary */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
            <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Datos del CFDI</h3>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Emisor:</dt>
                <dd className="text-gray-900 font-medium">{cfdi.nombre_emisor || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">RFC:</dt>
                <dd className="text-gray-900 font-mono text-xs">{cfdi.rfc_emisor || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Fecha:</dt>
                <dd className="text-gray-900">{cfdi.fecha_emision ? new Date(cfdi.fecha_emision).toLocaleDateString('es-MX') : '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Tipo:</dt>
                <dd className="text-gray-900">{cfdi.tipo_comprobante || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Metodo Pago:</dt>
                <dd className="text-gray-900">{cfdi.metodo_pago || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Moneda:</dt>
                <dd className="text-gray-900">{cfdi.moneda || 'MXN'}</dd>
              </div>
            </dl>

            {/* Tax breakdown from XML */}
            <div className="mt-3 pt-3 border-t border-gray-200">
              {parsingXml ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Leyendo impuestos del XML...
                </div>
              ) : parsedTaxes ? (
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Subtotal:</dt>
                    <dd className="text-gray-900">${parsedTaxes.subtotal.toFixed(2)}</dd>
                  </div>
                  {parsedTaxes.iva_trasladado != null && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">IVA Trasladado:</dt>
                      <dd className="text-gray-900">${parsedTaxes.iva_trasladado.toFixed(2)}</dd>
                    </div>
                  )}
                  {parsedTaxes.ieps_trasladado != null && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">IEPS Trasladado:</dt>
                      <dd className="text-gray-900">${parsedTaxes.ieps_trasladado.toFixed(2)}</dd>
                    </div>
                  )}
                  {parsedTaxes.isr_retenido != null && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">ISR Retenido:</dt>
                      <dd className="text-red-600">-${parsedTaxes.isr_retenido.toFixed(2)}</dd>
                    </div>
                  )}
                  {parsedTaxes.iva_retenido != null && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">IVA Retenido:</dt>
                      <dd className="text-red-600">-${parsedTaxes.iva_retenido.toFixed(2)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-gray-100">
                    <dt className="text-gray-700 font-medium">Total:</dt>
                    <dd className="text-gray-900 font-bold">${parsedTaxes.total.toFixed(2)} {cfdi.moneda || 'MXN'}</dd>
                  </div>
                </dl>
              ) : (
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Total:</dt>
                    <dd className="text-gray-900 font-bold">${cfdi.total?.toFixed(2) || '0.00'} {cfdi.moneda || 'MXN'}</dd>
                  </div>
                </dl>
              )}
            </div>
          </div>

          {/* Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre / Descripcion *</label>
              <input
                type="text"
                value={form.expense_name}
                onChange={e => setForm({ ...form, expense_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha Emision</label>
                <input
                  type="date"
                  value={form.expense_date}
                  onChange={e => setForm({ ...form, expense_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha de Pago *</label>
                <input
                  type="date"
                  value={form.payment_date}
                  onChange={e => setForm({ ...form, payment_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">No. Factura</label>
                <input
                  type="text"
                  value={form.expense_invoice}
                  onChange={e => setForm({ ...form, expense_invoice: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Concepto de Gasto *</label>
              <select
                value={form.expense_concept_id}
                onChange={e => setForm({ ...form, expense_concept_id: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Seleccionar concepto...</option>
                {concepts.map(c => (
                  <option key={c.expense_concept_id} value={c.expense_concept_id}>
                    {c.expense_concept_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Proveedor</label>
                <select
                  value={form.supplier_id}
                  onChange={e => setForm({ ...form, supplier_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="">Seleccionar proveedor...</option>
                  {suppliers.map(s => (
                    <option key={s.supplier_id} value={s.supplier_id}>
                      {s.supplier_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Cuenta Bancaria</label>
                <select
                  value={form.bank_account_id}
                  onChange={e => setForm({ ...form, bank_account_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="">Seleccionar cuenta...</option>
                  {bankAccounts.map(a => (
                    <option key={a.account_id} value={a.account_id}>
                      {a.account_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Exchange Rate */}
            <div className={`rounded-lg border p-3 transition-colors ${convertEnabled ? 'bg-teal-50 border-teal-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className={`w-4 h-4 ${convertEnabled ? 'text-teal-700' : 'text-gray-400'}`} />
                  <span className={`text-xs font-semibold ${convertEnabled ? 'text-teal-800' : 'text-gray-600'}`}>
                    Convertir de USD a MXN
                  </span>
                  {cfdi.moneda === 'USD' && (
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
                  {originalAmounts && (
                    <p className="text-[11px] text-teal-700">
                      Monto original: ${originalAmounts.total.toFixed(2)} USD
                    </p>
                  )}
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-[10px] font-medium text-teal-700 mb-0.5">Tipo de cambio USD - MXN</label>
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
                  {exchangeRate && parseFloat(exchangeRate) > 0 && originalAmounts && (
                    <p className="text-[11px] text-teal-600 font-medium">
                      ${originalAmounts.total.toFixed(2)} USD x {exchangeRate} = ${(originalAmounts.total * parseFloat(exchangeRate)).toFixed(2)} MXN
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Financial fields */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_subtotal}
                  onChange={e => {
                    const val = parseFloat(e.target.value) || 0;
                    setForm(prev => ({ ...prev, expense_subtotal: val, expense_total: val + prev.expense_iva + prev.expense_isr }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">IVA</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_iva}
                  onChange={e => {
                    const val = parseFloat(e.target.value) || 0;
                    setForm(prev => ({ ...prev, expense_iva: val, expense_total: prev.expense_subtotal + val + prev.expense_isr }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">ISR Retenido</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_isr}
                  onChange={e => {
                    const val = parseFloat(e.target.value) || 0;
                    setForm(prev => ({ ...prev, expense_isr: val, expense_total: prev.expense_subtotal + prev.expense_iva + val }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Total (calculado)</label>
              <div className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg font-semibold text-gray-900">
                ${form.expense_total.toFixed(2)}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 text-red-800 rounded-lg text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 rounded-b-2xl flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            {saving ? 'Creando...' : 'Crear Gasto'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CfdiExpenseModal;
