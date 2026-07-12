import React, { useState, useEffect } from 'react';
import { X, FileText, CircleAlert as AlertCircle, CircleCheck as CheckCircle, Loader as Loader2, Download, User, Tag, Shield, Mail, Send, ChevronDown, ChevronUp, Printer, Circle as XCircle } from 'lucide-react';
import { Invoice } from '../../types/invoice';
import { CustomerWithDetails } from '../../types/customer';
import { facturamaService } from '../../services/facturamaService';
import { facturamaConfigService } from '../../services/facturamaConfigService';
import { supabase } from '../../config/supabase';
import { SAT_CFDI_USES, SAT_TAX_REGIMES, isCfdiUseCompatible, getCompatibleCfdiUses } from '../../types/facturamaConfig';

interface CustomerOrderRecord {
  order_id: string;
  order_db_id: string;
  order_date: string;
  order_status: string;
  order_total_price: number;
  week_names: string[];
  invoice: Invoice | null;
  cfdi_status: 'none' | 'active' | 'cancelled';
}

interface MultiOrderCFDIModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerWithDetails;
  invoices: Invoice[];
  orderRecords: CustomerOrderRecord[];
  onSuccess: () => void;
}

type Step = 'loading' | 'preview' | 'confirm' | 'generating' | 'success' | 'cancelling' | 'cancelled' | 'error';

const MultiOrderCFDIModal: React.FC<MultiOrderCFDIModalProps> = ({
  isOpen,
  onClose,
  customer,
  invoices,
  orderRecords,
  onSuccess,
}) => {
  const [step, setStep] = useState<Step>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [cfdiResponse, setCfdiResponse] = useState<any>(null);
  const [configReady, setConfigReady] = useState<boolean | null>(null);
  const [emailAddress, setEmailAddress] = useState('');
  const [ccEmailAddress, setCcEmailAddress] = useState('yellowdyemx@gmail.com');
  const [emailSendState, setEmailSendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [emailErrorMessage, setEmailErrorMessage] = useState('');
  const [createdCfdiId, setCreatedCfdiId] = useState<string | null>(null);
  const [payloadPreview, setPayloadPreview] = useState<any>(null);
  const [payloadExpanded, setPayloadExpanded] = useState(false);
  const [selectedCfdiUse, setSelectedCfdiUse] = useState(customer.cfdi_use || 'G03');

  useEffect(() => {
    if (isOpen) {
      setStep('loading');
      setErrorMessage('');
      setCfdiResponse(null);
      setCreatedCfdiId(null);
      setEmailAddress(customer.customer_email || '');
      setCcEmailAddress('yellowdyemx@gmail.com');
      setEmailSendState('idle');
      setEmailErrorMessage('');
      setSelectedCfdiUse(customer.cfdi_use || 'G03');
      initialize();
    }
  }, [isOpen]);

  const initialize = async () => {
    try {
      const ready = await facturamaConfigService.isConfigured();
      setConfigReady(ready);
      setStep('preview');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al cargar los datos');
      setStep('error');
    }
  };

  const getMissingFields = (): string[] => {
    const missing: string[] = [];
    if (!customer.rfc) missing.push('RFC del cliente');
    if (!customer.billing_name) missing.push('Razón social / Nombre de facturación');
    if (!customer.tax_regime) missing.push('Régimen fiscal del cliente');
    if (!customer.billing_postal_code) missing.push('Código postal fiscal del cliente');
    if (customer.tax_regime && !isCfdiUseCompatible(customer.tax_regime, selectedCfdiUse)) {
      missing.push(
        `Uso CFDI "${selectedCfdiUse}" no es válido para el Régimen Fiscal "${customer.tax_regime}"`
      );
    }
    return missing;
  };

  const getCfdiUseLabel = (key: string) =>
    SAT_CFDI_USES.find(u => u.key === key)?.label || key;

  const getTaxRegimeLabel = (key: string) =>
    SAT_TAX_REGIMES.find(r => r.key === key)?.label || key;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const handleRequestConfirm = async () => {
    const missingFields = getMissingFields();
    if (missingFields.length > 0) {
      setErrorMessage(`Faltan datos fiscales del cliente: ${missingFields.join(', ')}`);
      setStep('error');
      return;
    }
    try {
      const payload = await facturamaService.buildCfdiPayload(customer, invoices, selectedCfdiUse);
      setPayloadPreview(payload);
    } catch {
      setPayloadPreview(null);
    }
    setPayloadExpanded(false);
    setStep('confirm');
  };

  const handleGenerate = async () => {
    try {
      setStep('generating');

      const primaryInvoice = invoices[0];
      const response = await facturamaService.createCfdiForMultipleOrders(customer, invoices, primaryInvoice.id, selectedCfdiUse);
      setCfdiResponse(response);
      setCreatedCfdiId(response.Id);

      if (invoices.length > 1) {
        const additionalIds = invoices.slice(1).map(inv => inv.id);
        await supabase
          .from('invoices')
          .update({
            facturama_cfdi_id: response.Id,
            facturama_cfdi_uuid: response.Complement?.TaxStamp?.Uuid || null,
            facturama_cfdi_status: response.Status || 'active',
            facturama_cfdi_created_at: new Date().toISOString(),
          })
          .in('id', additionalIds);
      }

      setStep('success');
      onSuccess();
    } catch (err: any) {
      console.error('[Multi CFDI Modal] Error generating CFDI:', err);
      setErrorMessage(err.message || 'Error al generar el CFDI');
      setStep('error');
    }
  };

  const handleDownloadPdf = async () => {
    if (!createdCfdiId) return;
    try {
      const blob = await facturamaService.downloadCfdiPdf(createdCfdiId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CFDI-MULTI-${invoices.map(i => i.invoice_number).join('-')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Error al descargar PDF: ' + (err.message || ''));
    }
  };

  const handleDownloadXml = async () => {
    if (!createdCfdiId) return;
    try {
      const xml = await facturamaService.downloadCfdiXml(createdCfdiId);
      const blob = new Blob([xml], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CFDI-MULTI-${invoices.map(i => i.invoice_number).join('-')}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Error al descargar XML: ' + (err.message || ''));
    }
  };

  const handlePrint = async () => {
    if (!createdCfdiId) return;
    try {
      const blob = await facturamaService.downloadCfdiPdf(createdCfdiId);
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (win) {
        win.addEventListener('load', () => {
          win.print();
        });
      }
    } catch (err: any) {
      alert('Error al imprimir PDF: ' + (err.message || ''));
    }
  };

  const handleCancelCfdi = async () => {
    if (!createdCfdiId) return;
    try {
      setStep('cancelling');
      const primaryInvoice = invoices[0];
      await facturamaService.cancelCfdi(createdCfdiId, primaryInvoice.id);

      if (invoices.length > 1) {
        const additionalIds = invoices.slice(1).map(inv => inv.id);
        await supabase
          .from('invoices')
          .update({ facturama_cfdi_status: 'cancelled' })
          .in('id', additionalIds);
      }

      onSuccess();
      setStep('cancelled');
    } catch (err: any) {
      console.error('[Multi CFDI Modal] Error cancelling CFDI:', err);
      setErrorMessage(err.message || 'Error al cancelar el CFDI');
      setStep('error');
    }
  };

  const handleSendEmail = async () => {
    if (!createdCfdiId || !emailAddress.trim()) return;
    const fakeInvoice = {
      ...invoices[0],
      facturama_cfdi_id: createdCfdiId,
      facturama_cfdi_uuid: cfdiResponse?.Complement?.TaxStamp?.Uuid || null,
      invoice_number: invoices.map(i => i.invoice_number).join(', '),
    };
    try {
      setEmailSendState('sending');
      setEmailErrorMessage('');
      const sends = [
        facturamaService.sendCfdiByEmail(createdCfdiId, emailAddress.trim(), fakeInvoice as Invoice),
      ];
      if (ccEmailAddress.trim() && ccEmailAddress.trim() !== emailAddress.trim()) {
        sends.push(facturamaService.sendCfdiByEmail(createdCfdiId, ccEmailAddress.trim(), fakeInvoice as Invoice));
      }
      await Promise.all(sends);
      setEmailSendState('sent');
    } catch (err: any) {
      setEmailErrorMessage(err.message || 'Error al enviar el correo');
      setEmailSendState('error');
    }
  };

  if (!isOpen) return null;

  const missingFields = getMissingFields();
  const cfdiUse = selectedCfdiUse;

  const totalGrossSubtotal = invoices.reduce((s, inv) => s + (inv.subtotal || 0), 0);
  const totalPlanDiscount = invoices.reduce((s, inv) => s + (inv.plan_discount_amount || 0), 0);
  const totalCouponDiscount = invoices.reduce((s, inv) => s + (inv.coupon_discount_amount || 0), 0);
  const totalCustomDiscount = invoices.reduce((s, inv) => s + (inv.custom_discount_amount || 0), 0);
  const totalPostTaxDiscount = totalCouponDiscount + totalCustomDiscount;
  const additionalPreTaxDiscount = totalPostTaxDiscount > 0
    ? parseFloat((totalPostTaxDiscount / (1 + 0.16)).toFixed(2))
    : 0;
  const totalAllDiscounts = parseFloat((totalPlanDiscount + additionalPreTaxDiscount).toFixed(2));
  const totalNetBase = parseFloat((totalGrossSubtotal - totalAllDiscounts).toFixed(2));
  const totalDelivery = invoices.reduce((s, inv) => s + (inv.delivery_option_price || 0), 0);
  const totalTax = parseFloat(((totalNetBase + totalDelivery) * 0.16).toFixed(2));
  const cfdiTotal = parseFloat((totalNetBase + totalDelivery + totalTax).toFixed(2));

  const isCloseable = step !== 'generating' && step !== 'confirm' && step !== 'cancelling';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-100 p-2 rounded-lg">
              <FileText className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 font-poppins">Generar CFDI 4.0</h2>
              <p className="text-sm text-gray-500">
                {invoices.length} ticket{invoices.length !== 1 ? 's' : ''} seleccionado{invoices.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            disabled={!isCloseable}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Config not ready */}
          {configReady === false && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-800">Facturama no está configurado</p>
                <p className="text-sm text-yellow-700 mt-1">
                  Ve a Administración &gt; Configuración y completa los datos de Facturama.
                </p>
              </div>
            </div>
          )}

          {/* Loading */}
          {step === 'loading' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
              <p className="text-gray-600">Cargando datos...</p>
            </div>
          )}

          {/* Preview */}
          {step === 'preview' && (
            <>
              {/* Orders included */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-blue-800 mb-2">Pedidos incluidos en este CFDI:</p>
                <div className="flex flex-wrap gap-2">
                  {orderRecords.map(rec => (
                    <span key={rec.order_id} className="text-xs font-mono bg-white border border-blue-200 text-blue-700 px-2 py-1 rounded">
                      {rec.order_id} — {rec.invoice?.invoice_number || 'sin ticket'}
                    </span>
                  ))}
                </div>
              </div>

              {/* Missing fields warning */}
              {missingFields.length > 0 && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-800">Datos fiscales incompletos del cliente</p>
                      <ul className="mt-2 space-y-1">
                        {missingFields.map((f, i) => (
                          <li key={i} className="text-sm text-red-700">• {f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Receiver */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>Receptor (Cliente)</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">Razón Social:</span>
                    <p className="font-medium text-gray-900">{customer.billing_name || <span className="text-red-500">Sin datos</span>}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">RFC:</span>
                    <p className="font-medium text-gray-900 font-mono">{customer.rfc || <span className="text-red-500">Sin RFC</span>}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Régimen Fiscal:</span>
                    <p className="font-medium text-gray-900">
                      {customer.tax_regime ? getTaxRegimeLabel(customer.tax_regime) : <span className="text-red-500">Sin régimen</span>}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">Uso CFDI:</span>
                    <select
                      value={selectedCfdiUse}
                      onChange={(e) => setSelectedCfdiUse(e.target.value)}
                      disabled={step !== 'preview'}
                      className="mt-0.5 w-full text-sm font-medium text-gray-900 bg-white border border-gray-300 rounded-md px-2 py-1 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      {(customer.tax_regime ? getCompatibleCfdiUses(customer.tax_regime) : SAT_CFDI_USES).map(opt => (
                        <option key={opt.key} value={opt.key}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="text-gray-500">C.P. Fiscal:</span>
                    <p className="font-medium text-gray-900">{customer.billing_postal_code || <span className="text-red-500">Sin C.P.</span>}</p>
                  </div>
                </div>
              </div>

              {/* Concepts by invoice */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
                  <Tag className="w-4 h-4" />
                  <span>Conceptos a Facturar</span>
                </h4>
                <div className="space-y-3">
                  {invoices.map(inv => {
                    const planDiscount = inv.plan_discount_amount || 0;
                    const couponDiscount = inv.coupon_discount_amount || 0;
                    const customDiscount = inv.custom_discount_amount || 0;
                    const grossSubtotal = inv.subtotal || 0;
                    const deliveryBase = inv.delivery_option_price || 0;
                    return (
                      <div key={inv.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        <div className="bg-gray-100 px-3 py-1.5 flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-600">Ticket {inv.invoice_number}</span>
                          <span className="text-xs text-gray-500 font-mono">{orderRecords.find(r => r.invoice?.id === inv.id)?.order_id || ''}</span>
                        </div>
                        <div className="divide-y divide-gray-100">
                          <div className="flex justify-between items-center text-sm px-3 py-1.5">
                            <span className="text-gray-700">{inv.invoice_summary || `Resumen de pedido ${inv.invoice_number}`}</span>
                            <span className="font-medium text-gray-900 ml-4 tabular-nums">{formatCurrency(grossSubtotal)}</span>
                          </div>
                          {planDiscount > 0 && (
                            <div className="flex justify-between items-center text-sm px-3 py-1.5 text-red-600 bg-red-50">
                              <span>Descuento de plan</span>
                              <span className="tabular-nums">-{formatCurrency(planDiscount)}</span>
                            </div>
                          )}
                          {couponDiscount > 0 && (
                            <div className="flex justify-between items-center text-sm px-3 py-1.5 text-orange-600 bg-orange-50">
                              <span>Descuento de cupón</span>
                              <span className="tabular-nums">-{formatCurrency(couponDiscount)}</span>
                            </div>
                          )}
                          {customDiscount > 0 && (
                            <div className="flex justify-between items-center text-sm px-3 py-1.5 text-orange-600 bg-orange-50">
                              <span>Descuento personalizado</span>
                              <span className="tabular-nums">-{formatCurrency(customDiscount)}</span>
                            </div>
                          )}
                          {deliveryBase > 0 && (
                            <div className="flex justify-between items-center text-sm px-3 py-1.5 text-gray-600">
                              <span>Servicio de entrega a domicilio</span>
                              <span className="tabular-nums">{formatCurrency(deliveryBase)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="space-y-1 pt-1 border-t border-gray-300">
                    <div className="flex justify-between items-center text-sm text-gray-600">
                      <span>Base gravable total (sin IVA):</span>
                      <span className="tabular-nums">{formatCurrency(totalNetBase + totalDelivery)}</span>
                    </div>
                    {totalPlanDiscount > 0 && (
                      <div className="flex justify-between items-center text-sm text-red-600">
                        <span>Descuentos de plan:</span>
                        <span className="tabular-nums">-{formatCurrency(totalPlanDiscount)}</span>
                      </div>
                    )}
                    {totalPostTaxDiscount > 0 && (
                      <div className="flex justify-between items-center text-sm text-orange-600">
                        <span>
                          {totalCouponDiscount > 0 && totalCustomDiscount > 0
                            ? 'Descuentos (cupón + personalizado):'
                            : totalCouponDiscount > 0
                              ? 'Descuento de cupón:'
                              : 'Descuento personalizado:'}
                        </span>
                        <span className="tabular-nums">-{formatCurrency(totalPostTaxDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-sm text-gray-600">
                      <span>IVA 16%:</span>
                      <span className="tabular-nums">{formatCurrency(totalTax)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-bold text-gray-900 pt-1 border-t border-gray-300">
                      <span>Total CFDI:</span>
                      <span className="tabular-nums">{formatCurrency(cfdiTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security notice */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="flex items-start space-x-2">
                  <Shield className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700">
                    Este CFDI cubrirá {invoices.length} ticket{invoices.length !== 1 ? 's' : ''} en un solo comprobante.
                    Todos los pedidos seleccionados quedarán vinculados al mismo UUID fiscal.
                  </p>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex space-x-3 pt-2">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleRequestConfirm}
                  disabled={missingFields.length > 0 || configReady === false}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  <FileText className="w-5 h-5" />
                  <span>Timbrar CFDI</span>
                </button>
              </div>
            </>
          )}

          {/* Confirmation */}
          {step === 'confirm' && (
            <div className="space-y-5">
              <div className="flex flex-col items-center text-center space-y-3 py-4">
                <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center">
                  <FileText className="w-8 h-8 text-amber-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Confirmar generación de CFDI</h3>
                <p className="text-sm text-gray-500 max-w-xs">
                  Estás a punto de generar un comprobante fiscal. Esta acción es irreversible.
                </p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl divide-y divide-gray-200 text-sm">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-gray-600">Receptor</span>
                  <span className="font-medium text-gray-900">{customer.billing_name || customer.rfc}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-gray-600">RFC</span>
                  <span className="font-mono font-medium text-gray-900">{customer.rfc}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-gray-600">Tickets incluidos</span>
                  <span className="font-medium text-gray-900">{invoices.length}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-gray-600">Total CFDI</span>
                  <span className="text-base font-bold text-gray-900">{formatCurrency(cfdiTotal)}</span>
                </div>
              </div>

              {payloadPreview && (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setPayloadExpanded(v => !v)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-semibold text-gray-700"
                  >
                    <span>Payload exacto que se enviará a Facturama</span>
                    {payloadExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {payloadExpanded && (
                    <div className="bg-gray-900 p-4 overflow-x-auto max-h-80 overflow-y-auto">
                      <pre className="text-xs text-green-300 font-mono whitespace-pre leading-relaxed">
                        {JSON.stringify(payloadPreview, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  Una vez timbrado, el CFDI queda registrado ante el SAT y no puede modificarse.
                  Verifica que los datos sean correctos antes de continuar.
                </p>
              </div>

              <div className="flex space-x-3 pt-1">
                <button
                  onClick={() => setStep('preview')}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Regresar
                </button>
                <button
                  onClick={handleGenerate}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-bold transition-colors flex items-center justify-center space-x-2"
                >
                  <FileText className="w-5 h-5" />
                  <span>Confirmar y Timbrar</span>
                </button>
              </div>
            </div>
          )}

          {/* Generating */}
          {step === 'generating' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
              <p className="text-lg font-medium text-gray-900">Generando CFDI...</p>
              <p className="text-sm text-gray-500 text-center">
                Conectando con Facturama y timbrando ante el SAT. Por favor espera.
              </p>
            </div>
          )}

          {/* Cancelling */}
          {step === 'cancelling' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-red-500" />
              <p className="text-lg font-medium text-gray-900">Cancelando CFDI...</p>
              <p className="text-sm text-gray-500 text-center">
                Procesando la cancelación ante el SAT. Por favor espera.
              </p>
            </div>
          )}

          {/* Success */}
          {step === 'success' && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center py-6 space-y-3">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-emerald-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">CFDI Generado Exitosamente</h3>
                <p className="text-sm text-gray-500">
                  {invoices.length} ticket{invoices.length !== 1 ? 's' : ''} vinculado{invoices.length !== 1 ? 's' : ''} al mismo comprobante fiscal
                </p>
                {cfdiResponse?.Complement?.TaxStamp?.Uuid && (
                  <div className="bg-gray-100 rounded-lg px-4 py-2 w-full">
                    <p className="text-xs text-gray-500 mb-1">Folio Fiscal (UUID)</p>
                    <p className="font-mono text-sm text-gray-800 break-all">{cfdiResponse.Complement.TaxStamp.Uuid}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  onClick={handlePrint}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar PDF</span>
                </button>
                <button
                  onClick={handleDownloadXml}
                  className="flex items-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar XML</span>
                </button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-blue-600" />
                  <p className="text-sm font-semibold text-blue-800">Enviar CFDI por correo</p>
                </div>
                {emailSendState === 'sent' ? (
                  <div className="flex items-center space-x-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <p className="text-sm font-medium">CFDI enviado correctamente a {emailAddress}</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex space-x-2">
                        <input
                          type="email"
                          value={emailAddress}
                          onChange={e => { setEmailAddress(e.target.value); setEmailSendState('idle'); setEmailErrorMessage(''); }}
                          placeholder="correo@ejemplo.com"
                          className="flex-1 px-3 py-2 border border-blue-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                          disabled={emailSendState === 'sending'}
                        />
                        <button
                          onClick={handleSendEmail}
                          disabled={emailSendState === 'sending' || !emailAddress.trim()}
                          className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                          {emailSendState === 'sending' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                          <span>{emailSendState === 'sending' ? 'Enviando...' : 'Enviar'}</span>
                        </button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-blue-600 font-medium w-6 flex-shrink-0">CC:</span>
                        <input
                          type="email"
                          value={ccEmailAddress}
                          onChange={e => setCcEmailAddress(e.target.value)}
                          placeholder="copia@ejemplo.com"
                          className="flex-1 px-3 py-1.5 border border-blue-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white text-gray-600"
                          disabled={emailSendState === 'sending'}
                        />
                      </div>
                    </div>
                    {emailSendState === 'error' && (
                      <p className="text-xs text-red-600">{emailErrorMessage}</p>
                    )}
                  </>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100">
                <button
                  onClick={handleCancelCfdi}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancelar CFDI ante el SAT</span>
                </button>
              </div>

              <div className="text-center">
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}

          {/* Cancelled confirmation */}
          {step === 'cancelled' && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center py-8 space-y-3">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="w-10 h-10 text-red-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">CFDI Cancelado</h3>
                <p className="text-sm text-gray-500 max-w-xs">
                  El comprobante fiscal ha sido cancelado correctamente ante el SAT.
                  Los tickets ya no están vinculados a ningún CFDI activo.
                </p>
                {createdCfdiId && (
                  <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2 w-full text-left">
                    <p className="text-xs text-red-500 mb-1">CFDI cancelado</p>
                    <p className="font-mono text-sm text-red-700 break-all">{createdCfdiId}</p>
                  </div>
                )}
              </div>

              <div className="text-center">
                <button
                  onClick={onClose}
                  className="px-8 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-medium transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}

          {/* Error */}
          {step === 'error' && (
            <div className="space-y-6">
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3">
                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-800">Error al procesar el CFDI</p>
                  <p className="text-sm text-red-700 mt-1">{errorMessage}</p>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => { initialize(); }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Reintentar
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-colors font-medium"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MultiOrderCFDIModal;
