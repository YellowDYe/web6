import React, { useState, useEffect } from 'react';
import { X, FileText, CircleAlert as AlertCircle, CircleCheck as CheckCircle, Loader as Loader2, Download, Circle as XCircle, User, Tag, Shield, Mail, Send, Code, Pencil, RefreshCw, History, ArrowRight } from 'lucide-react';
import { Invoice } from '../../types/invoice';
import { OrderWithDetails } from '../../types/order';
import { Customer } from '../../types/customer';
import { facturamaService } from '../../services/facturamaService';
import { facturamaConfigService } from '../../services/facturamaConfigService';
import { invoiceService } from '../../services/invoiceService';
import { SAT_CFDI_USES, SAT_TAX_REGIMES, isCfdiUseCompatible } from '../../types/facturamaConfig';

interface CfdiRecord {
  id: string;
  facturama_cfdi_id: string;
  cfdi_uuid: string | null;
  cfdi_status: string;
  cfdi_date: string | null;
  total_amount: number;
  payment_method: string | null;
  payment_form: string | null;
  related_cfdi_uuid: string | null;
  relation_type: string | null;
  cancellation_motive: string | null;
  created_at: string;
}

interface FacturaCFDIModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice;
  order: OrderWithDetails;
  customer: Customer | null;
  onInvoiceUpdated: () => void;
}

type ModalView = 'main' | 'new-cfdi' | 'substitution' | 'generating' | 'success' | 'error' | 'cancelling';

const FacturaCFDIModal: React.FC<FacturaCFDIModalProps> = ({
  isOpen,
  onClose,
  invoice,
  order,
  customer,
  onInvoiceUpdated,
}) => {
  const [view, setView] = useState<ModalView>('main');
  const [errorMessage, setErrorMessage] = useState('');
  const [cfdiResponse, setCfdiResponse] = useState<any>(null);
  const [currentInvoice, setCurrentInvoice] = useState<Invoice>(invoice);
  const [configReady, setConfigReady] = useState<boolean | null>(null);
  const [emailAddress, setEmailAddress] = useState('');
  const [ccEmailAddress, setCcEmailAddress] = useState('yellowdyemx@gmail.com');
  const [emailSendState, setEmailSendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [emailErrorMessage, setEmailErrorMessage] = useState('');
  const [showPayload, setShowPayload] = useState(false);
  const [payloadJson, setPayloadJson] = useState<string | null>(null);
  const [payloadLoading, setPayloadLoading] = useState(false);
  const [mealDescription, setMealDescription] = useState('');
  const [deliveryDescription, setDeliveryDescription] = useState('Servicio de entrega a domicilio');
  const [originalMealDescription, setOriginalMealDescription] = useState('');
  const [originalDeliveryDescription] = useState('Servicio de entrega a domicilio');
  const [paymentMethod, setPaymentMethod] = useState<'PUE' | 'PPD'>('PUE');
  const [paymentForm, setPaymentForm] = useState('03');

  // CFDI history
  const [cfdiHistory, setCfdiHistory] = useState<CfdiRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Substitution state
  const [substitutionTarget, setSubstitutionTarget] = useState<CfdiRecord | null>(null);
  const [cancellingCfdiId, setCancellingCfdiId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setView('main');
      setErrorMessage('');
      setCfdiResponse(null);
      setCurrentInvoice(invoice);
      setEmailAddress(invoice.customer_email || '');
      setCcEmailAddress('yellowdyemx@gmail.com');
      setEmailSendState('idle');
      setEmailErrorMessage('');
      const initDesc = invoice.invoice_summary || `Resumen de pedido ${invoice.invoice_number}`;
      setMealDescription(initDesc);
      setOriginalMealDescription(initDesc);
      setDeliveryDescription('Servicio de entrega a domicilio');
      setPaymentMethod('PUE');
      setPaymentForm('03');
      setShowPayload(false);
      setPayloadJson(null);
      setSubstitutionTarget(null);
      setCancellingCfdiId(null);
      checkConfig();
      loadCfdiHistory();
    }
  }, [isOpen, invoice]);

  const checkConfig = async () => {
    const ready = await facturamaConfigService.isConfigured();
    setConfigReady(ready);
  };

  const loadCfdiHistory = async () => {
    setHistoryLoading(true);
    try {
      const records = await facturamaService.getCfdisForOrder(invoice.id);
      setCfdiHistory(records);
    } catch (err) {
      console.error('[CFDI Modal] Error loading history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const getMissingFields = (): string[] => {
    const missing: string[] = [];
    if (!customer) { missing.push('Datos del cliente no disponibles'); return missing; }
    if (!customer.rfc) missing.push('RFC del cliente');
    if (!customer.billing_name) missing.push('Razon social / Nombre de facturacion');
    if (!customer.tax_regime) missing.push('Regimen fiscal del cliente');
    if (!customer.billing_postal_code) missing.push('Codigo postal fiscal del cliente');
    const usoCfdi = (customer as any).cfdi_use || 'G03';
    if (customer.tax_regime && !isCfdiUseCompatible(customer.tax_regime, usoCfdi)) {
      missing.push(
        `Uso CFDI "${usoCfdi}" no es valido para el Regimen Fiscal "${customer.tax_regime}" — edita el cliente para corregirlo`
      );
    }
    return missing;
  };

  const getCfdiUseLabel = (key: string) => {
    return SAT_CFDI_USES.find(u => u.key === key)?.label || key;
  };

  const getTaxRegimeLabel = (key: string) => {
    return SAT_TAX_REGIMES.find(r => r.key === key)?.label || key;
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const handlePreviewPayload = async () => {
    if (!customer) return;
    setPayloadLoading(true);
    setShowPayload(true);
    try {
      const config = await facturamaConfigService.getFacturamaConfig();
      if (!config) { setPayloadJson('"Facturama no esta configurado"'); return; }
      const overrides = {
        mealDescription: mealDescription.trim() || undefined,
        deliveryDescription: deliveryDescription.trim() || undefined,
        paymentMethod,
        paymentForm,
      };
      const { request } = facturamaService.buildCfdiPayloadPreview(invoice, customer, config, overrides);
      if (substitutionTarget?.cfdi_uuid) {
        (request as any).Relations = { Type: '04', Cfdis: [{ Uuid: substitutionTarget.cfdi_uuid }] };
      }
      setPayloadJson(JSON.stringify(request, null, 2));
    } catch (err: any) {
      setPayloadJson(`"Error: ${err.message}"`);
    } finally {
      setPayloadLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!customer) {
      setErrorMessage('No hay datos del cliente disponibles');
      setView('error');
      return;
    }

    const missingFields = getMissingFields();
    if (missingFields.length > 0) {
      setErrorMessage(`Faltan datos fiscales del cliente: ${missingFields.join(', ')}`);
      setView('error');
      return;
    }

    try {
      setView('generating');
      const overrides = {
        mealDescription: mealDescription.trim() || undefined,
        deliveryDescription: deliveryDescription.trim() || undefined,
        paymentMethod,
        paymentForm,
      };
      const response = await facturamaService.createCfdi(invoice, customer, overrides);
      setCfdiResponse(response);

      const updated = await invoiceService.getInvoiceByOrderId(order.order_id);
      if (updated) setCurrentInvoice(updated);

      await loadCfdiHistory();
      setView('success');
      onInvoiceUpdated();
    } catch (err: any) {
      console.error('[CFDI Modal] Error generating CFDI:', err);
      setErrorMessage(err.message || 'Error al generar el CFDI');
      setView('error');
    }
  };

  const handleGenerateSubstitution = async () => {
    if (!customer || !substitutionTarget?.cfdi_uuid) {
      setErrorMessage('No hay CFDI seleccionado para sustituir');
      setView('error');
      return;
    }

    const missingFields = getMissingFields();
    if (missingFields.length > 0) {
      setErrorMessage(`Faltan datos fiscales del cliente: ${missingFields.join(', ')}`);
      setView('error');
      return;
    }

    try {
      setView('generating');
      const overrides = {
        mealDescription: mealDescription.trim() || undefined,
        deliveryDescription: deliveryDescription.trim() || undefined,
        paymentMethod,
        paymentForm,
      };

      const response = await facturamaService.createSubstitutionCfdi(
        invoice,
        customer,
        substitutionTarget.cfdi_uuid,
        overrides
      );
      setCfdiResponse(response);

      // Cancel the original CFDI with motive 01
      const newUuid = response.Complement?.TaxStamp?.Uuid;
      if (newUuid) {
        await facturamaService.cancelCfdiWithSubstitution(
          substitutionTarget.facturama_cfdi_id,
          invoice.id,
          newUuid
        );
      }

      const updated = await invoiceService.getInvoiceByOrderId(order.order_id);
      if (updated) setCurrentInvoice(updated);

      await loadCfdiHistory();
      setView('success');
      onInvoiceUpdated();
    } catch (err: any) {
      console.error('[CFDI Modal] Error generating substitution CFDI:', err);
      setErrorMessage(err.message || 'Error al generar el CFDI de sustitucion');
      setView('error');
    }
  };

  const handleCancelCfdi = async (cfdi: CfdiRecord) => {
    if (!cfdi.facturama_cfdi_id) return;

    try {
      setCancellingCfdiId(cfdi.facturama_cfdi_id);
      setView('cancelling');
      await facturamaService.cancelCfdi(cfdi.facturama_cfdi_id, invoice.id, '02');

      const updated = await invoiceService.getInvoiceByOrderId(order.order_id);
      if (updated) setCurrentInvoice(updated);

      await loadCfdiHistory();
      onInvoiceUpdated();
      setView('main');
    } catch (err: any) {
      console.error('[CFDI Modal] Error cancelling CFDI:', err);
      setErrorMessage(err.message || 'Error al cancelar el CFDI');
      setView('error');
    } finally {
      setCancellingCfdiId(null);
    }
  };

  const handleDownloadPdf = async (cfdiId?: string) => {
    const id = cfdiId || currentInvoice.facturama_cfdi_id;
    if (!id) return;
    try {
      const blob = await facturamaService.downloadCfdiPdf(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CFDI-${currentInvoice.invoice_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Error al descargar PDF: ' + (err.message || ''));
    }
  };

  const handleDownloadXml = async (cfdiId?: string) => {
    const id = cfdiId || currentInvoice.facturama_cfdi_id;
    if (!id) return;
    try {
      const xml = await facturamaService.downloadCfdiXml(id);
      const blob = new Blob([xml], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CFDI-${currentInvoice.invoice_number}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Error al descargar XML: ' + (err.message || ''));
    }
  };

  const handleSendEmail = async () => {
    const cfdiId = cfdiResponse?.Id || currentInvoice.facturama_cfdi_id;
    if (!cfdiId || !emailAddress.trim()) return;
    const invoiceForEmail: Invoice = cfdiResponse?.Id
      ? {
          ...currentInvoice,
          facturama_cfdi_id: cfdiResponse.Id,
          facturama_cfdi_uuid: cfdiResponse.Complement?.TaxStamp?.Uuid || currentInvoice.facturama_cfdi_uuid,
        }
      : currentInvoice;
    try {
      setEmailSendState('sending');
      setEmailErrorMessage('');
      const sends = [
        facturamaService.sendCfdiByEmail(cfdiId, emailAddress.trim(), invoiceForEmail),
      ];
      if (ccEmailAddress.trim() && ccEmailAddress.trim() !== emailAddress.trim()) {
        sends.push(facturamaService.sendCfdiByEmail(cfdiId, ccEmailAddress.trim(), invoiceForEmail));
      }
      await Promise.all(sends);
      setEmailSendState('sent');
    } catch (err: any) {
      setEmailErrorMessage(err.message || 'Error al enviar el correo');
      setEmailSendState('error');
    }
  };

  const startSubstitution = (cfdi: CfdiRecord) => {
    setSubstitutionTarget(cfdi);
    setPaymentMethod('PPD');
    setPaymentForm('99');
    setShowPayload(false);
    setPayloadJson(null);
    const initDesc = invoice.invoice_summary || `Resumen de pedido ${invoice.invoice_number}`;
    setMealDescription(initDesc);
    setDeliveryDescription('Servicio de entrega a domicilio');
    setView('substitution');
  };

  if (!isOpen) return null;

  const missingFields = getMissingFields();
  const activeCfdis = cfdiHistory.filter(c => c.cfdi_status === 'active');
  const hasActiveCfdi = activeCfdis.length > 0;
  const cfdiUse = (customer as any)?.cfdi_use || 'G03';

  const planDiscount = currentInvoice.plan_discount_amount || 0;
  const couponDiscount = currentInvoice.coupon_discount_amount || 0;
  const customDiscount = currentInvoice.custom_discount_amount || 0;
  const grossSubtotal = currentInvoice.subtotal || 0;
  const postTaxDiscount = couponDiscount + customDiscount;
  const additionalPreTaxDiscount = postTaxDiscount > 0
    ? parseFloat((postTaxDiscount / 1.16).toFixed(2))
    : 0;
  const totalMealDiscount = parseFloat((planDiscount + additionalPreTaxDiscount).toFixed(2));
  const netBase = parseFloat((grossSubtotal - totalMealDiscount).toFixed(2));
  const derivedMealTax = parseFloat((netBase * 0.16).toFixed(2));
  const deliveryBase = currentInvoice.delivery_option_price || 0;
  const derivedDeliveryTax = parseFloat((deliveryBase * 0.16).toFixed(2));
  const cfdiTotal = parseFloat((netBase + derivedMealTax + deliveryBase + derivedDeliveryTax).toFixed(2));

  const renderCfdiHistory = () => {
    if (historyLoading) {
      return (
        <div className="flex items-center space-x-2 py-4 justify-center text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Cargando historial...</span>
        </div>
      );
    }

    if (cfdiHistory.length === 0) return null;

    return (
      <div className="bg-gray-50 rounded-xl p-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
          <History className="w-4 h-4" />
          <span>Historial de CFDIs para este pedido</span>
        </h4>
        <div className="space-y-2">
          {cfdiHistory.map((cfdi) => (
            <div
              key={cfdi.id}
              className={`border rounded-lg p-3 ${
                cfdi.cfdi_status === 'active'
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className={`inline-block w-2 h-2 rounded-full ${
                      cfdi.cfdi_status === 'active' ? 'bg-emerald-500' : 'bg-red-400'
                    }`} />
                    <span className="text-xs font-mono text-gray-600 truncate">
                      {cfdi.cfdi_uuid || cfdi.facturama_cfdi_id}
                    </span>
                  </div>
                  <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500">
                    <span>{formatCurrency(cfdi.total_amount)}</span>
                    <span>{cfdi.payment_method || '-'}</span>
                    <span className={`font-medium ${cfdi.cfdi_status === 'active' ? 'text-emerald-700' : 'text-red-600'}`}>
                      {cfdi.cfdi_status === 'active' ? 'Activo' : 'Cancelado'}
                    </span>
                    {cfdi.related_cfdi_uuid && (
                      <span className="text-blue-600 font-medium">Sustitucion</span>
                    )}
                    {cfdi.cfdi_date && (
                      <span>{new Date(cfdi.cfdi_date).toLocaleDateString('es-MX')}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-1 ml-2">
                  {cfdi.cfdi_status === 'active' && (
                    <>
                      <button
                        onClick={() => handleDownloadPdf(cfdi.facturama_cfdi_id)}
                        className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors"
                        title="Descargar PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => startSubstitution(cfdi)}
                        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        title="Emitir sustitucion"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleCancelCfdi(cfdi)}
                        disabled={cancellingCfdiId === cfdi.facturama_cfdi_id}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50"
                        title="Cancelar CFDI"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderFiscalPreview = () => (
    <div className="space-y-4">
      {/* Receiver (customer) */}
      <div className="bg-gray-50 rounded-xl p-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
          <User className="w-4 h-4" />
          <span>Receptor (Cliente)</span>
        </h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Nombre / Razon Social:</span>
            <p className="font-medium text-gray-900">{customer?.billing_name || <span className="text-red-500">Sin datos</span>}</p>
          </div>
          <div>
            <span className="text-gray-500">RFC:</span>
            <p className="font-medium text-gray-900 font-mono">{customer?.rfc || <span className="text-red-500">Sin RFC</span>}</p>
          </div>
          <div>
            <span className="text-gray-500">Regimen Fiscal:</span>
            <p className="font-medium text-gray-900">{customer?.tax_regime ? getTaxRegimeLabel(customer.tax_regime) : <span className="text-red-500">Sin regimen</span>}</p>
          </div>
          <div>
            <span className="text-gray-500">Uso CFDI:</span>
            <p className="font-medium text-gray-900">{getCfdiUseLabel(cfdiUse)}</p>
          </div>
          <div>
            <span className="text-gray-500">C.P. Fiscal:</span>
            <p className="font-medium text-gray-900">{customer?.billing_postal_code || <span className="text-red-500">Sin C.P.</span>}</p>
          </div>
        </div>
      </div>

      {/* Payment Method */}
      <div className="bg-gray-50 rounded-xl p-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
          <FileText className="w-4 h-4" />
          <span>Metodo y Forma de Pago</span>
          <span className="text-xs font-normal text-gray-400 ml-1">(editable)</span>
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Metodo de Pago</label>
            <select
              value={paymentMethod}
              onChange={e => {
                const method = e.target.value as 'PUE' | 'PPD';
                setPaymentMethod(method);
                if (method === 'PPD') {
                  setPaymentForm('99');
                } else if (paymentForm === '99') {
                  setPaymentForm('03');
                }
                setShowPayload(false);
                setPayloadJson(null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
            >
              <option value="PUE">PUE - Pago en una exhibicion</option>
              <option value="PPD">PPD - Pago en parcialidades o diferido</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Forma de Pago</label>
            <select
              value={paymentForm}
              onChange={e => { setPaymentForm(e.target.value); setShowPayload(false); setPayloadJson(null); }}
              disabled={paymentMethod === 'PPD'}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white disabled:bg-gray-100 disabled:text-gray-500"
            >
              <option value="01">01 - Efectivo</option>
              <option value="03">03 - Transferencia electronica de fondos</option>
              <option value="04">04 - Tarjeta de credito</option>
              <option value="28">28 - Tarjeta de debito</option>
              <option value="99">99 - Por definir</option>
            </select>
            {paymentMethod === 'PPD' && (
              <p className="text-xs text-gray-400 mt-1">PPD requiere forma de pago "99 - Por definir"</p>
            )}
          </div>
        </div>
      </div>

      {/* Concepts */}
      <div className="bg-gray-50 rounded-xl p-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center space-x-2">
          <Tag className="w-4 h-4" />
          <span>Conceptos a Facturar</span>
          <span className="text-xs font-normal text-gray-400 ml-1">(editable)</span>
        </h4>
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm py-1 border-b border-gray-200 gap-3">
            <div className="flex-1 relative group">
              <input
                type="text"
                value={mealDescription}
                onChange={e => { setMealDescription(e.target.value); setShowPayload(false); setPayloadJson(null); }}
                className="w-full bg-transparent border-b border-dashed border-gray-300 hover:border-emerald-400 focus:border-emerald-500 focus:bg-white focus:px-2 focus:rounded text-gray-700 text-sm py-0.5 outline-none transition-all"
              />
              <Pencil className="w-3 h-3 text-gray-300 group-hover:text-emerald-500 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
              {mealDescription !== originalMealDescription && (
                <span className="absolute -top-3 right-0 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 rounded">Editado</span>
              )}
            </div>
            <span className="font-medium text-gray-900 ml-4 whitespace-nowrap">{formatCurrency(grossSubtotal)}</span>
          </div>
          {totalMealDiscount > 0 && (
            <div className="flex justify-between items-center text-sm text-red-600">
              <span>Descuento{planDiscount > 0 && additionalPreTaxDiscount > 0 ? ' total' : planDiscount > 0 ? ' de plan' : ' (cupon/personalizado)'}:</span>
              <span>-{formatCurrency(totalMealDiscount)}</span>
            </div>
          )}
          {deliveryBase > 0 && (
            <div className="flex justify-between items-center text-sm py-1 border-b border-gray-200 gap-3">
              <div className="flex-1 relative group">
                <input
                  type="text"
                  value={deliveryDescription}
                  onChange={e => { setDeliveryDescription(e.target.value); setShowPayload(false); setPayloadJson(null); }}
                  className="w-full bg-transparent border-b border-dashed border-gray-300 hover:border-emerald-400 focus:border-emerald-500 focus:bg-white focus:px-2 focus:rounded text-gray-700 text-sm py-0.5 outline-none transition-all"
                />
                <Pencil className="w-3 h-3 text-gray-300 group-hover:text-emerald-500 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
                {deliveryDescription !== originalDeliveryDescription && (
                  <span className="absolute -top-3 right-0 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 rounded">Editado</span>
                )}
              </div>
              <span className="font-medium text-gray-900 ml-4 whitespace-nowrap">{formatCurrency(deliveryBase)}</span>
            </div>
          )}
          <div className="flex justify-between items-center text-sm text-gray-600 pt-1">
            <span>Base gravable (sin IVA):</span>
            <span>{formatCurrency(netBase + deliveryBase)}</span>
          </div>
          <div className="flex justify-between items-center text-sm text-gray-600">
            <span>IVA 16%:</span>
            <span>{formatCurrency(derivedMealTax + derivedDeliveryTax)}</span>
          </div>
          <div className="flex justify-between items-center text-sm font-bold text-gray-900 border-t border-gray-300 pt-2">
            <span>Total CFDI:</span>
            <span>{formatCurrency(cfdiTotal)}</span>
          </div>
        </div>
      </div>

      {/* Security notice */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
        <div className="flex items-start space-x-2">
          <Shield className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700">
            Al timbrar, el CFDI queda registrado ante el SAT y no puede deshacerse facilmente.
            Verifica que todos los datos fiscales sean correctos antes de continuar.
          </p>
        </div>
      </div>

      {/* Payload preview */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <button
          onClick={handlePreviewPayload}
          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-medium text-gray-700"
        >
          <div className="flex items-center space-x-2">
            <Code className="w-4 h-4 text-gray-500" />
            <span>Ver JSON exacto que se enviara a Facturama</span>
          </div>
          <span className="text-xs text-gray-400">{showPayload ? 'Ocultar' : 'Mostrar'}</span>
        </button>
        {showPayload && (
          <div className="border-t border-gray-200 bg-gray-900 p-4 max-h-80 overflow-y-auto">
            {payloadLoading ? (
              <div className="flex items-center space-x-2 text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs">Construyendo payload...</span>
              </div>
            ) : (
              <pre className="text-xs text-green-300 font-mono whitespace-pre-wrap break-all leading-relaxed">
                {payloadJson}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderEmailSection = () => (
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
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${view === 'substitution' ? 'bg-blue-100' : 'bg-emerald-100'}`}>
              {view === 'substitution' ? (
                <RefreshCw className="w-5 h-5 text-blue-600" />
              ) : (
                <FileText className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 font-poppins">
                {view === 'substitution' ? 'Sustitucion de CFDI' : 'Generar CFDI 4.0'}
              </h2>
              <p className="text-sm text-gray-500">
                {view === 'substitution'
                  ? `Sustituye CFDI: ${substitutionTarget?.cfdi_uuid?.substring(0, 16)}...`
                  : 'Factura electronica via Facturama'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            disabled={view === 'generating' || view === 'cancelling'}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Config not ready warning */}
          {configReady === false && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-800">Facturama no esta configurado</p>
                <p className="text-sm text-yellow-700 mt-1">
                  Ve a Administracion &gt; Configuracion y completa los datos de Facturama antes de generar CFDIs.
                </p>
              </div>
            </div>
          )}

          {/* ===================== MAIN VIEW ===================== */}
          {view === 'main' && (
            <>
              {/* Active CFDI notice with download/email */}
              {hasActiveCfdi && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold text-emerald-800">Este ticket tiene CFDI(s) activo(s)</p>
                      <p className="text-xs text-emerald-600 mt-1">
                        Puedes descargar, cancelar o emitir una sustitucion desde el historial.
                      </p>
                    </div>
                  </div>

                  {/* Quick actions for latest active CFDI */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      onClick={() => handleDownloadPdf(activeCfdis[0]?.facturama_cfdi_id)}
                      className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar PDF</span>
                    </button>
                    <button
                      onClick={() => handleDownloadXml(activeCfdis[0]?.facturama_cfdi_id)}
                      className="flex items-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar XML</span>
                    </button>
                  </div>

                  {/* Email section */}
                  <div className="mt-4">
                    {renderEmailSection()}
                  </div>
                </div>
              )}

              {/* CFDI History */}
              {renderCfdiHistory()}

              {/* Option to create new CFDI */}
              {!hasActiveCfdi && (
                <>
                  {/* Missing fiscal fields warning */}
                  {missingFields.length > 0 && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                      <div className="flex items-start space-x-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-red-800">Datos fiscales incompletos del cliente</p>
                          <ul className="mt-2 space-y-1">
                            {missingFields.map((f, i) => (
                              <li key={i} className="text-sm text-red-700">&bull; {f}</li>
                            ))}
                          </ul>
                          <p className="text-sm text-red-600 mt-2">
                            Edita el perfil del cliente para completar estos datos antes de generar el CFDI.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {renderFiscalPreview()}

                  {/* Action buttons */}
                  <div className="flex space-x-3 pt-2">
                    <button
                      onClick={onClose}
                      className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleGenerate}
                      disabled={missingFields.length > 0 || configReady === false}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                    >
                      <FileText className="w-5 h-5" />
                      <span>Timbrar CFDI</span>
                    </button>
                  </div>
                </>
              )}

              {/* If has active CFDI, show option to create new one (substitution via history) */}
              {hasActiveCfdi && (
                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </>
          )}

          {/* ===================== SUBSTITUTION VIEW ===================== */}
          {view === 'substitution' && (
            <>
              {/* Related CFDI info */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <h4 className="text-sm font-semibold text-blue-800 mb-2 flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4" />
                  <span>CFDI Relacionado (Sustitucion)</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-blue-600">Tipo de Relacion:</span>
                    <p className="font-medium text-blue-900">04 - Sustitucion de los CFDI previos</p>
                  </div>
                  <div>
                    <span className="text-blue-600">UUID a sustituir:</span>
                    <p className="font-mono text-xs text-blue-900 break-all">{substitutionTarget?.cfdi_uuid}</p>
                  </div>
                </div>
                <div className="mt-2 p-2 bg-blue-100/60 rounded-lg">
                  <p className="text-xs text-blue-700">
                    Al timbrar este CFDI, se cancelara automaticamente el CFDI original con motivo 01
                    (Comprobante emitido con errores con relacion) y se vinculara al nuevo.
                  </p>
                </div>
              </div>

              {/* Missing fiscal fields */}
              {missingFields.length > 0 && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-800">Datos fiscales incompletos</p>
                      <ul className="mt-2 space-y-1">
                        {missingFields.map((f, i) => (
                          <li key={i} className="text-sm text-red-700">&bull; {f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {renderFiscalPreview()}

              {/* Action buttons */}
              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => { setView('main'); setSubstitutionTarget(null); }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Volver
                </button>
                <button
                  onClick={handleGenerateSubstitution}
                  disabled={missingFields.length > 0 || configReady === false}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>Timbrar Sustitucion</span>
                </button>
              </div>
            </>
          )}

          {/* ===================== GENERATING STATE ===================== */}
          {view === 'generating' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
              <p className="text-lg font-medium text-gray-900">Generando CFDI...</p>
              <p className="text-sm text-gray-500 text-center">
                Conectando con Facturama y timbrando la factura ante el SAT. Por favor espera.
              </p>
            </div>
          )}

          {/* ===================== CANCELLING STATE ===================== */}
          {view === 'cancelling' && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-red-500" />
              <p className="text-lg font-medium text-gray-900">Cancelando CFDI...</p>
            </div>
          )}

          {/* ===================== SUCCESS STATE ===================== */}
          {view === 'success' && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center py-6 space-y-3">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-emerald-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">CFDI Generado Exitosamente</h3>
                {cfdiResponse?.Complement?.TaxStamp?.Uuid && (
                  <div className="bg-gray-100 rounded-lg px-4 py-2">
                    <p className="text-xs text-gray-500 mb-1">Folio Fiscal (UUID)</p>
                    <p className="font-mono text-sm text-gray-800 break-all">{cfdiResponse.Complement.TaxStamp.Uuid}</p>
                  </div>
                )}
                {substitutionTarget && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
                    <p className="text-xs text-blue-600 mb-1">Sustituye al CFDI</p>
                    <p className="font-mono text-xs text-blue-800 break-all">{substitutionTarget.cfdi_uuid}</p>
                    <p className="text-xs text-blue-600 mt-1">El CFDI original fue cancelado con motivo 01</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  onClick={() => handleDownloadPdf(cfdiResponse?.Id)}
                  className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar PDF</span>
                </button>
                <button
                  onClick={() => handleDownloadXml(cfdiResponse?.Id)}
                  className="flex items-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar XML</span>
                </button>
              </div>

              {renderEmailSection()}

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

          {/* ===================== ERROR STATE ===================== */}
          {view === 'error' && (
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
                  onClick={() => setView(substitutionTarget ? 'substitution' : 'main')}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Volver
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

export default FacturaCFDIModal;
