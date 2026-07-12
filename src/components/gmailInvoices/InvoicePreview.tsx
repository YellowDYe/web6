import React, { useState, useEffect } from 'react';
import { ArrowLeft, CircleCheck as CheckCircle, Circle as XCircle, Mail, FileText, Code, CircleAlert as AlertCircle, Zap, RefreshCw, DollarSign } from 'lucide-react';
import { GmailInvoiceImport, ExtractedInvoiceData } from '../../types/gmailConfig';
import { gmailInvoiceService } from '../../services/gmailInvoiceService';
import { expenseService } from '../../services/expenseService';
import { ExpenseConcept } from '../../types/expenseConcept';
import { supabase } from '../../config/supabase';

interface InvoicePreviewProps {
  invoiceImport: GmailInvoiceImport;
  onBack: () => void;
  onApproved: () => void;
  onRejected: () => void;
}

const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoiceImport, onBack, onApproved, onRejected }) => {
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
  const [concepts, setConcepts] = useState<ExpenseConcept[]>([]);
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [bankAccounts, setBankAccounts] = useState<{ account_id: string; account_name: string }[]>([]);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchedRuleName, setMatchedRuleName] = useState<string | null>(null);
  const [exchangeRate, setExchangeRate] = useState('');
  const [fetchingRate, setFetchingRate] = useState(false);
  const [convertEnabled, setConvertEnabled] = useState(false);
  const [originalAmounts, setOriginalAmounts] = useState<{ subtotal: number; iva: number; isr: number; total: number } | null>(null);

  useEffect(() => {
    loadDropdownData();
    prefillForm(invoiceImport.extracted_data);
    if (invoiceImport.matched_rule_id) {
      loadMatchedRule(invoiceImport.matched_rule_id);
    }
    const data = invoiceImport.extracted_data;
    const isUSD = data.currency === 'USD' || data.original_currency === 'USD';
    if (isUSD) {
      setConvertEnabled(true);
      setOriginalAmounts({
        subtotal: data.subtotal || 0,
        iva: data.iva || 0,
        isr: data.isr || 0,
        total: data.total || 0,
      });
    }
  }, [invoiceImport]);

  const loadDropdownData = async () => {
    const [conceptsRes, suppliersRes, accountsRes] = await Promise.all([
      supabase.from('expense_concepts').select('expense_concept_id, expense_concept_name').order('expense_concept_name'),
      supabase.from('suppliers').select('supplier_id, supplier_name').eq('is_active', true).order('supplier_name'),
      supabase.from('bank_accounts').select('account_id, account_name').order('account_name'),
    ]);
    setConcepts((conceptsRes.data || []) as unknown as ExpenseConcept[]);
    setSuppliers(suppliersRes.data || []);
    setBankAccounts(accountsRes.data || []);
  };

  const loadMatchedRule = async (ruleId: string) => {
    const { data } = await supabase
      .from('gmail_invoice_rules')
      .select('rule_name')
      .eq('id', ruleId)
      .maybeSingle();
    setMatchedRuleName(data?.rule_name || null);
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
    setForm(prev => ({
      ...prev,
      expense_subtotal: Math.round(src.subtotal * rate * 100) / 100,
      expense_iva: Math.round(src.iva * rate * 100) / 100,
      expense_isr: Math.round(src.isr * rate * 100) / 100,
      expense_total: Math.round(src.total * rate * 100) / 100,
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
      const amounts = {
        subtotal: form.expense_subtotal,
        iva: form.expense_iva,
        isr: form.expense_isr,
        total: form.expense_total,
      };
      setOriginalAmounts(amounts);
    } else {
      if (originalAmounts) {
        setForm(prev => ({
          ...prev,
          expense_subtotal: originalAmounts.subtotal,
          expense_iva: originalAmounts.iva,
          expense_isr: originalAmounts.isr,
          expense_total: originalAmounts.total,
        }));
      }
      setExchangeRate('');
      setOriginalAmounts(null);
    }
  };

  const prefillForm = (data: ExtractedInvoiceData) => {
    const rawData = invoiceImport.extracted_data as Record<string, unknown> | null;
    setForm({
      expense_name: data.description || data.supplier_name || invoiceImport.subject || '',
      expense_date: data.invoice_date || new Date(invoiceImport.received_at).toISOString().split('T')[0],
      expense_concept_id: (rawData?.expense_concept_id as string) || '',
      supplier_id: (rawData?.supplier_id as string) || '',
      bank_account_id: (rawData?.bank_account_id as string) || '',
      expense_subtotal: data.subtotal || 0,
      expense_isr: data.isr || 0,
      expense_iva: data.iva || 0,
      expense_total: data.total || 0,
      expense_invoice: data.invoice_number || '',
    });
  };

  const handleApprove = async () => {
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
        expense_date: form.expense_date,
        expense_concept_id: form.expense_concept_id,
        supplier_id: form.supplier_id || null,
        bank_account_id: form.bank_account_id || 'BA1',
        expense_subtotal: form.expense_subtotal,
        expense_isr: form.expense_isr,
        expense_iva: form.expense_iva,
        expense_total: form.expense_total,
        expense_invoice: form.expense_invoice || undefined,
      });

      await gmailInvoiceService.approveImport(invoiceImport.id, expense.expense_id);
      onApproved();
    } catch (err: any) {
      setError(err.message || 'Error al crear el gasto');
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setError('Ingresa una razon de rechazo');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await gmailInvoiceService.rejectImport(invoiceImport.id, rejectionReason.trim());
      onRejected();
    } catch (err: any) {
      setError(err.message || 'Error al rechazar');
    } finally {
      setSaving(false);
    }
  };

  const getSourceLabel = (sourceType: string) => {
    switch (sourceType) {
      case 'xml': return { icon: <Code className="w-4 h-4" />, label: 'XML (CFDI)', color: 'text-green-600 bg-green-50' };
      case 'pdf': return { icon: <FileText className="w-4 h-4" />, label: 'PDF', color: 'text-red-600 bg-red-50' };
      default: return { icon: <Mail className="w-4 h-4" />, label: 'Cuerpo del email', color: 'text-blue-600 bg-blue-50' };
    }
  };

  const source = getSourceLabel(invoiceImport.source_type);
  const isAlreadyProcessed = invoiceImport.status !== 'pending';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a la bandeja
        </button>
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${source.color}`}>
          {source.icon}
          {source.label}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Email Info */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Informacion del Email</h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">De:</dt>
                <dd className="text-gray-900 font-medium text-right">{invoiceImport.from_name} &lt;{invoiceImport.from_email}&gt;</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Asunto:</dt>
                <dd className="text-gray-900 text-right max-w-[60%] truncate">{invoiceImport.subject}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Fecha:</dt>
                <dd className="text-gray-900">{new Date(invoiceImport.received_at).toLocaleString('es-MX')}</dd>
              </div>
              {invoiceImport.attachment_filename && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Archivo:</dt>
                  <dd className="text-gray-900">{invoiceImport.attachment_filename}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-gray-500">Confianza:</dt>
                <dd className={`font-semibold ${
                  (invoiceImport.extracted_data?.confidence || 0) >= 0.8 ? 'text-green-600' :
                  (invoiceImport.extracted_data?.confidence || 0) >= 0.5 ? 'text-amber-600' : 'text-red-600'
                }`}>
                  {Math.round((invoiceImport.extracted_data?.confidence || 0) * 100)}%
                </dd>
              </div>
            </dl>
          </div>

          {/* Extracted Data Summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Datos Extraidos</h3>
            <dl className="space-y-2 text-sm">
              {invoiceImport.extracted_data?.supplier_name && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Proveedor:</dt>
                  <dd className="text-gray-900">{invoiceImport.extracted_data.supplier_name}</dd>
                </div>
              )}
              {invoiceImport.extracted_data?.supplier_rfc && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">RFC:</dt>
                  <dd className="text-gray-900 font-mono text-xs">{invoiceImport.extracted_data.supplier_rfc}</dd>
                </div>
              )}
              {invoiceImport.extracted_data?.invoice_number && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Folio:</dt>
                  <dd className="text-gray-900">{invoiceImport.extracted_data.invoice_number}</dd>
                </div>
              )}
              {invoiceImport.extracted_data?.subtotal != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Subtotal:</dt>
                  <dd className="text-gray-900">${invoiceImport.extracted_data.subtotal.toFixed(2)}</dd>
                </div>
              )}
              {invoiceImport.extracted_data?.iva != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">IVA:</dt>
                  <dd className="text-gray-900">${invoiceImport.extracted_data.iva.toFixed(2)}</dd>
                </div>
              )}
              {invoiceImport.extracted_data?.total != null && (
                <div className="flex justify-between border-t pt-2 mt-2">
                  <dt className="text-gray-700 font-medium">Total:</dt>
                  <dd className="text-gray-900 font-bold">${invoiceImport.extracted_data.total.toFixed(2)}</dd>
                </div>
              )}
              {(invoiceImport.extracted_data?.currency || invoiceImport.extracted_data?.original_currency) && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Moneda:</dt>
                  <dd className={`font-medium ${
                    (invoiceImport.extracted_data.original_currency || invoiceImport.extracted_data.currency) !== 'MXN'
                      ? 'text-teal-700' : 'text-gray-900'
                  }`}>
                    {invoiceImport.extracted_data.original_currency || invoiceImport.extracted_data.currency}
                    {invoiceImport.extracted_data.applied_exchange_rate && (
                      <span className="text-xs text-teal-600 ml-1">(TC: {invoiceImport.extracted_data.applied_exchange_rate})</span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Body preview */}
          {invoiceImport.raw_body_preview && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Vista previa del email</h3>
              <div className="bg-gray-50 rounded-lg p-3 max-h-48 overflow-y-auto">
                <p className="text-xs text-gray-600 whitespace-pre-wrap font-mono leading-relaxed">
                  {invoiceImport.raw_body_preview}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Expense Form */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            {isAlreadyProcessed ? 'Datos del gasto' : 'Crear Gasto'}
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre / Descripcion</label>
              <input
                type="text"
                value={form.expense_name}
                onChange={e => setForm({ ...form, expense_name: e.target.value })}
                disabled={isAlreadyProcessed}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha</label>
                <input
                  type="date"
                  value={form.expense_date}
                  onChange={e => setForm({ ...form, expense_date: e.target.value })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">No. Factura</label>
                <input
                  type="text"
                  value={form.expense_invoice}
                  onChange={e => setForm({ ...form, expense_invoice: e.target.value })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
                />
              </div>
            </div>

            {matchedRuleName && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-800">
                <Zap className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Prellenado por regla: <strong>{matchedRuleName}</strong></span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Concepto de Gasto *</label>
              <select
                value={form.expense_concept_id}
                onChange={e => setForm({ ...form, expense_concept_id: e.target.value })}
                disabled={isAlreadyProcessed}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
              >
                <option value="">Seleccionar concepto...</option>
                {concepts.map(c => (
                  <option key={c.expense_concept_id} value={c.expense_concept_id}>
                    {c.expense_concept_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Proveedor</label>
              <select
                value={form.supplier_id}
                onChange={e => setForm({ ...form, supplier_id: e.target.value })}
                disabled={isAlreadyProcessed}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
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
                disabled={isAlreadyProcessed}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
              >
                <option value="">Seleccionar cuenta...</option>
                {bankAccounts.map(a => (
                  <option key={a.account_id} value={a.account_id}>
                    {a.account_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Exchange Rate Toggle -- always visible on pending invoices */}
            {!isAlreadyProcessed && (
              <div className={`rounded-lg border p-3 transition-colors ${convertEnabled ? 'bg-teal-50 border-teal-200' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className={`w-4 h-4 ${convertEnabled ? 'text-teal-700' : 'text-gray-400'}`} />
                    <span className={`text-xs font-semibold ${convertEnabled ? 'text-teal-800' : 'text-gray-600'}`}>
                      Convertir de USD a MXN
                    </span>
                    {invoiceImport.extracted_data.currency === 'USD' && (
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
                        <label className="block text-[10px] font-medium text-teal-700 mb-0.5">Tipo de cambio USD → MXN</label>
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
            )}

            {isAlreadyProcessed && invoiceImport.extracted_data.applied_exchange_rate && (
              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-teal-700" />
                  <span className="text-xs text-teal-800">
                    Convertido de {invoiceImport.extracted_data.original_currency || 'USD'}: ${invoiceImport.extracted_data.original_total?.toFixed(2)} x {invoiceImport.extracted_data.applied_exchange_rate} = ${form.expense_total.toFixed(2)} MXN
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_subtotal}
                  onChange={e => setForm({ ...form, expense_subtotal: parseFloat(e.target.value) || 0 })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">IVA</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_iva}
                  onChange={e => setForm({ ...form, expense_iva: parseFloat(e.target.value) || 0 })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">ISR Retenido</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_isr}
                  onChange={e => setForm({ ...form, expense_isr: parseFloat(e.target.value) || 0 })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Total *</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.expense_total}
                  onChange={e => setForm({ ...form, expense_total: parseFloat(e.target.value) || 0 })}
                  disabled={isAlreadyProcessed}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-50 font-semibold"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 text-red-800 rounded-lg text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Actions */}
            {!isAlreadyProcessed && (
              <div className="pt-3 border-t border-gray-200 space-y-3">
                {!showRejectForm ? (
                  <div className="flex gap-3">
                    <button
                      onClick={handleApprove}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {saving ? 'Creando gasto...' : 'Aprobar y Crear Gasto'}
                    </button>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Rechazar
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Razon de rechazo</label>
                      <textarea
                        value={rejectionReason}
                        onChange={e => setRejectionReason(e.target.value)}
                        placeholder="Ej: No es una factura, duplicado, etc."
                        rows={2}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={handleReject}
                        disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        {saving ? 'Rechazando...' : 'Confirmar Rechazo'}
                      </button>
                      <button
                        onClick={() => setShowRejectForm(false)}
                        className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Already processed info */}
            {isAlreadyProcessed && (
              <div className={`p-3 rounded-lg text-sm ${
                invoiceImport.status === 'approved' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                {invoiceImport.status === 'approved' && (
                  <p>Gasto creado: <span className="font-medium">{invoiceImport.expense_id}</span></p>
                )}
                {invoiceImport.status === 'rejected' && (
                  <p>Rechazado: <span className="font-medium">{invoiceImport.rejection_reason}</span></p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePreview;
