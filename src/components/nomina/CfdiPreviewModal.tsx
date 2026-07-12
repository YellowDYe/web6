import React, { useState, useEffect } from 'react';
import { X, FileText, Send, Loader as Loader2, CircleCheck as CheckCircle, TriangleAlert as AlertTriangle, Code, ChevronDown, ChevronRight } from 'lucide-react';
import { cfdiNominaService } from '../../services/cfdiNominaService';
import { payrollConfigService } from '../../services/payrollConfigService';
import { PayrollPeriod, EmployeePayroll } from '../../types/payroll';

interface CfdiPreviewModalProps {
  calculation: {
    id: string;
    employee_id: string;
    employee_name?: string;
    salario_base_diario: number;
    sdi: number;
    days_paid: number;
    sueldo: number;
    total_percepciones: number;
    total_deducciones: number;
    total_neto: number;
    imss_empleado: number;
    isr_retenido: number;
    subsidio_empleo: number;
    employee?: EmployeePayroll;
  };
  period: PayrollPeriod;
  onClose: () => void;
  onStamped: () => void;
}

const CfdiPreviewModal: React.FC<CfdiPreviewModalProps> = ({ calculation, period, onClose, onStamped }) => {
  const [email, setEmail] = useState(calculation.employee?.email || '');
  const [stamping, setStamping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stamped, setStamped] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [payloadPreview, setPayloadPreview] = useState<any>(null);
  const [showPayload, setShowPayload] = useState(false);
  const [loadingPayload, setLoadingPayload] = useState(false);
  const [cfdiTotals, setCfdiTotals] = useState<{ subtotal: number; descuento: number; total: number } | null>(null);

  useEffect(() => {
    if (calculation.employee) {
      const errors = cfdiNominaService.validateEmployeeData(calculation.employee as EmployeePayroll);
      setValidationErrors(errors);
    }
    loadPayload();
  }, []);

  const loadPayload = async () => {
    try {
      setLoadingPayload(true);
      const config = await payrollConfigService.getConfig();
      if (!config) return;

      const payload = await cfdiNominaService.buildPayrollCfdiPayloadPreview(
        calculation as any,
        period.start_date,
        period.end_date,
        period.payment_date,
        config.registro_patronal,
        config.codigo_postal,
        config.metodo_pago || 'PUE'
      );
      setPayloadPreview(payload);

      const complement = payload?.Complemento?.Payroll;
      if (complement) {
        const perceptions: any[] = complement.Perceptions?.Details || [];
        const deductions: any[] = complement.Deductions?.Details || [];
        const otherPayments: any[] = complement.OtherPayments || [];

        const totalPerc = perceptions.reduce((s, p) => s + (p.TaxedAmount || 0) + (p.ExemptAmount || 0), 0);
        const subsidioAmount = otherPayments.reduce((s, o) => s + (o.Amount || 0), 0);
        const totalDed = deductions.reduce((s, d) => s + (d.Amount || 0), 0);

        const subtotal = totalPerc + subsidioAmount;
        const descuento = totalDed;
        const total = parseFloat((subtotal - descuento).toFixed(2));
        setCfdiTotals({ subtotal, descuento, total });
      }
    } catch (err: any) {
      console.warn('No se pudo cargar el payload preview:', err.message);
    } finally {
      setLoadingPayload(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  const handleStamp = async () => {
    try {
      setStamping(true);
      setError(null);

      const config = await payrollConfigService.getConfig();
      if (!config) throw new Error('Configuracion patronal no establecida');

      const cfdiRecord = await cfdiNominaService.stampPayrollCfdi(
        calculation as any,
        period.start_date,
        period.end_date,
        period.payment_date,
        config.registro_patronal,
        config.codigo_postal,
        config.metodo_pago || 'PUE'
      );

      if (cfdiRecord.facturama_cfdi_id && email) {
        try {
          await cfdiNominaService.sendCfdiByEmail(
            cfdiRecord.facturama_cfdi_id,
            email,
            config.cfdi_cc_email || null,
            calculation.employee_name || calculation.employee?.nombre || ''
          );
        } catch (emailErr: any) {
          console.warn('[CFDI Nomina] Error enviando email:', emailErr.message);
        }
      }

      setStamped(true);
      setTimeout(() => onStamped(), 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStamping(false);
    }
  };

  const subsidioForCfdi = Number(calculation.subsidio_empleo || 0) > 0 ? Number(calculation.subsidio_empleo) : 0.01;
  const expectedCfdiTotal = Number(calculation.total_percepciones) + subsidioForCfdi - Number(calculation.total_deducciones);
  const totalMismatch = cfdiTotals !== null && Math.abs(cfdiTotals.total - expectedCfdiTotal) > 0.05;

  if (stamped) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/40" />
        <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-8 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">CFDI Timbrado</h3>
          <p className="text-sm text-gray-600">El recibo de nomina se timbro exitosamente.</p>
          {email && <p className="text-xs text-gray-500 mt-2">Enviado a: {email}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-100 p-2 rounded-lg">
              <FileText className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Vista Previa CFDI</h3>
              <p className="text-xs text-gray-500">Nomina 1.2 - CFDI 4.0</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
          )}

          {validationErrors.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="text-sm font-semibold text-amber-800">Datos del empleado incompletos</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5">
                {validationErrors.map((err, idx) => (
                  <li key={idx} className="text-xs text-amber-700">{err}</li>
                ))}
              </ul>
              <p className="text-xs text-amber-600 mt-2">Corrija los datos del empleado antes de timbrar.</p>
            </div>
          )}

          {/* Employee Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Receptor</h4>
            <p className="text-sm font-medium text-gray-900">{calculation.employee_name || calculation.employee?.nombre}</p>
            <p className="text-xs text-gray-500 mt-0.5">RFC: {calculation.employee?.rfc || '---'}</p>
          </div>

          {/* Period Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Periodo</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-500">Inicio:</span>
                <span className="ml-1 text-gray-900">{period.start_date}</span>
              </div>
              <div>
                <span className="text-gray-500">Fin:</span>
                <span className="ml-1 text-gray-900">{period.end_date}</span>
              </div>
              <div>
                <span className="text-gray-500">Pago:</span>
                <span className="ml-1 text-gray-900">{period.payment_date}</span>
              </div>
              <div>
                <span className="text-gray-500">Dias:</span>
                <span className="ml-1 text-gray-900">{calculation.days_paid}</span>
              </div>
            </div>
          </div>

          {/* Amounts — app calc vs actual CFDI payload */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-2">
              Montos del CFDI
              {loadingPayload && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
            </h4>

            {totalMismatch && cfdiTotals && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">Diferencia en montos detectada</p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    El total del CFDI ({formatCurrency(cfdiTotals.total)}) difiere del esperado ({formatCurrency(expectedCfdiTotal)}). Verifique antes de timbrar.
                  </p>
                </div>
              </div>
            )}

            <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
              {/* App-side values */}
              <div className="px-4 py-2 bg-gray-50">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Calculo en la app</p>
              </div>
              <div className="flex justify-between px-4 py-2.5 text-sm">
                <span className="text-gray-600">Sueldo</span>
                <span className="font-medium text-gray-900">{formatCurrency(calculation.sueldo)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5 text-sm">
                <span className="text-gray-600">Total Percepciones</span>
                <span className="font-medium text-gray-900">{formatCurrency(calculation.total_percepciones)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5 text-sm">
                <span className="text-gray-600">IMSS Empleado</span>
                <span className="font-medium text-red-600">-{formatCurrency(calculation.imss_empleado)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5 text-sm">
                <span className="text-gray-600">ISR Retenido</span>
                <span className="font-medium text-red-600">-{formatCurrency(calculation.isr_retenido)}</span>
              </div>
              {Number(calculation.subsidio_empleo) > 0 && (
                <div className="flex justify-between px-4 py-2.5 text-sm">
                  <span className="text-gray-600">Subsidio al Empleo</span>
                  <span className="font-medium text-green-600">+{formatCurrency(calculation.subsidio_empleo)}</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5 text-sm font-semibold bg-gray-50">
                <span className="text-gray-700">Neto a depositar</span>
                <span className="text-gray-900">{formatCurrency(Number(calculation.total_neto))}</span>
              </div>

              {/* CFDI payload totals */}
              {cfdiTotals !== null ? (
                <>
                  <div className="px-4 py-2 bg-teal-50">
                    <p className="text-[11px] font-semibold text-teal-600 uppercase tracking-wide">Totales enviados a Facturama (XML)</p>
                  </div>
                  <div className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-gray-600">Subtotal CFDI</span>
                    <span className="font-medium text-gray-900">{formatCurrency(cfdiTotals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-gray-600">Descuento CFDI</span>
                    <span className="font-medium text-red-600">-{formatCurrency(cfdiTotals.descuento)}</span>
                  </div>
                  <div className={`flex justify-between px-4 py-2.5 text-sm font-bold ${totalMismatch ? 'bg-amber-50' : 'bg-teal-50'}`}>
                    <span className={totalMismatch ? 'text-amber-800' : 'text-teal-800'}>Total CFDI (timbrado)</span>
                    <span className={totalMismatch ? 'text-amber-700' : 'text-teal-700'}>{formatCurrency(cfdiTotals.total)}</span>
                  </div>
                </>
              ) : !loadingPayload ? null : (
                <div className="px-4 py-4 text-center text-xs text-gray-400">Cargando totales del CFDI...</div>
              )}
            </div>
          </div>

          {/* Raw Payload JSON */}
          <div className="space-y-2">
            <button
              onClick={() => setShowPayload(v => !v)}
              disabled={loadingPayload || !payloadPreview}
              className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase hover:text-gray-600 transition-colors disabled:cursor-not-allowed"
            >
              {loadingPayload ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : showPayload ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <Code className="w-3.5 h-3.5" />
              Payload JSON (Facturama)
            </button>
            {showPayload && payloadPreview && (
              <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto max-h-64 overflow-y-auto">
                <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">
                  {JSON.stringify(payloadPreview, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Enviar a email (auto)</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              placeholder="email@ejemplo.com"
            />
            <p className="text-[11px] text-gray-400 mt-1">Se enviara automaticamente con copia al admin al timbrar.</p>
          </div>
        </div>

        {/* Actions */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end space-x-3 rounded-b-xl">
          <button onClick={onClose} className="px-4 py-2.5 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium">
            Cancelar
          </button>
          <button
            onClick={handleStamp}
            disabled={stamping || validationErrors.length > 0}
            className="inline-flex items-center px-5 py-2.5 text-sm bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition-colors"
          >
            {stamping ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            {stamping ? 'Timbrando...' : 'Timbrar CFDI'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CfdiPreviewModal;
