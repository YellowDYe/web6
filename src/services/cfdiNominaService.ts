import { supabase } from '../config/supabase';
import { facturamaConfigService } from './facturamaConfigService';
import { mailgunService } from './mailgunService';
import { payrollConfigService } from './payrollConfigService';
import { PayrollCalculation, EmployeePayroll } from '../types/payroll';
import { PayrollCfdi } from '../types/cfdiNomina';

const ENTIDAD_FEDERATIVA_MAP: Record<string, string> = {
  'AGU': 'AGU', 'AGUASCALIENTES': 'AGU',
  'BCN': 'BCN', 'BAJA CALIFORNIA': 'BCN', 'BAJA CALIFORNIA NORTE': 'BCN',
  'BCS': 'BCS', 'BAJA CALIFORNIA SUR': 'BCS',
  'CAM': 'CAM', 'CAMPECHE': 'CAM',
  'CHP': 'CHP', 'CHIAPAS': 'CHP',
  'CHH': 'CHH', 'CHIHUAHUA': 'CHH',
  'CMX': 'CMX', 'CIUDAD DE MEXICO': 'CMX', 'CDMX': 'CMX',
  'COA': 'COA', 'COAHUILA': 'COA', 'COAHUILA DE ZARAGOZA': 'COA',
  'COL': 'COL', 'COLIMA': 'COL',
  'DUR': 'DUR', 'DURANGO': 'DUR',
  'GUA': 'GUA', 'GUANAJUATO': 'GUA',
  'GRO': 'GRO', 'GUERRERO': 'GRO',
  'HID': 'HID', 'HIDALGO': 'HID',
  'JAL': 'JAL', 'JALISCO': 'JAL',
  'MEX': 'MEX', 'ESTADO DE MEXICO': 'MEX', 'MEXICO': 'MEX',
  'MIC': 'MIC', 'MICHOACAN': 'MIC', 'MICHOACAN DE OCAMPO': 'MIC',
  'MOR': 'MOR', 'MORELOS': 'MOR',
  'NAY': 'NAY', 'NAYARIT': 'NAY',
  'NLE': 'NLE', 'NUEVO LEON': 'NLE',
  'OAX': 'OAX', 'OAXACA': 'OAX',
  'PUE': 'PUE', 'PUEBLA': 'PUE',
  'QUE': 'QUE', 'QUERETARO': 'QUE',
  'ROO': 'ROO', 'QUINTANA ROO': 'ROO',
  'SLP': 'SLP', 'SAN LUIS POTOSI': 'SLP',
  'SIN': 'SIN', 'SINALOA': 'SIN',
  'SON': 'SON', 'SONORA': 'SON',
  'TAB': 'TAB', 'TABASCO': 'TAB',
  'TAM': 'TAM', 'TAMAULIPAS': 'TAM',
  'TLA': 'TLA', 'TLAXCALA': 'TLA',
  'VER': 'VER', 'VERACRUZ': 'VER', 'VERACRUZ DE IGNACIO DE LA LLAVE': 'VER',
  'YUC': 'YUC', 'YUCATAN': 'YUC',
  'ZAC': 'ZAC', 'ZACATECAS': 'ZAC',
};

const PERIODICIDAD_MAP: Record<string, string> = {
  'Diario': '01',
  'Semanal': '02',
  'Decenal': '03',
  'Quincenal': '04',
  'Mensual': '05',
  'Bimestral': '06',
  'Unidad obra': '07',
  'Comision': '08',
  'Precio alzado': '09',
  'Otra periodicidad': '99',
  '01': '01',
  '02': '02',
  '03': '03',
  '04': '04',
  '05': '05',
};

const TIPO_CONTRATO_MAP: Record<string, string> = {
  'Indeterminado': '01',
  'Obra determinada': '02',
  'Tiempo determinado': '03',
  'Temporada': '04',
  'Sujeto a prueba': '05',
  'Jubilados': '09',
  'Por tiempo indeterminado': '01',
  '01': '01',
  '02': '02',
  '03': '03',
};

const TIPO_JORNADA_MAP: Record<string, string> = {
  'Diurna': '01',
  'Nocturna': '02',
  'Mixta': '03',
  'Por hora': '04',
  'Reducida': '05',
  'Continuada': '06',
  'Partida': '07',
  'Por turnos': '08',
  '01': '01',
  '02': '02',
  '03': '03',
  '04': '04',
  '05': '05',
};

const RIESGO_PUESTO_MAP: Record<string, string> = {
  'Clase I': '1',
  'Clase II': '2',
  'Clase III': '3',
  'Clase IV': '4',
  'Clase V': '5',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
};

class CfdiNominaService {
  private async getAuthHeader(): Promise<string> {
    const config = await facturamaConfigService.getFacturamaConfig();
    if (!config || !config.username || !config.password) {
      throw new Error('Facturama no está configurado');
    }
    return 'Basic ' + btoa(`${config.username}:${config.password}`);
  }

  private async getBaseUrl(): Promise<string> {
    const config = await facturamaConfigService.getFacturamaConfig();
    if (config?.environment === 'production') {
      return 'https://api.facturama.mx';
    }
    return 'https://apisandbox.facturama.mx';
  }

  private async makeRequest<T>(endpoint: string, method: string, body?: any): Promise<T> {
    const baseUrl = await this.getBaseUrl();
    const authHeader = await this.getAuthHeader();

    const response = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      let message = `Error ${response.status}`;
      if (errorData?.Message) {
        message = errorData.Message;
      } else if (errorData?.message) {
        message = errorData.message;
      }
      if (errorData?.ModelState) {
        const details = Object.values(errorData.ModelState).flat().join('; ');
        if (details) message += ` - ${details}`;
      }
      throw new Error(message);
    }

    if (response.status === 204) return {} as T;
    return response.json();
  }

  validateEmployeeData(employee: EmployeePayroll): string[] {
    const errors: string[] = [];
    if (!employee.rfc || employee.rfc.length !== 13) {
      errors.push(`RFC inválido (${employee.rfc || 'vacío'}) - debe tener 13 caracteres`);
    }
    if (!employee.curp || employee.curp.length !== 18) {
      errors.push(`CURP inválido (${employee.curp || 'vacío'}) - debe tener 18 caracteres`);
    }
    if (!employee.codigo_postal) {
      errors.push('Código postal del empleado es requerido');
    }
    if (!employee.nss) {
      errors.push('NSS es requerido');
    }
    const entFed = this.mapEntidadFederativa(employee.entidad_federativa);
    if (!entFed) {
      errors.push(`Entidad federativa "${employee.entidad_federativa}" no reconocida`);
    }
    return errors;
  }

  private mapEntidadFederativa(value: string | null): string | undefined {
    if (!value) return undefined;
    return ENTIDAD_FEDERATIVA_MAP[value] || ENTIDAD_FEDERATIVA_MAP[value.toUpperCase()] || undefined;
  }

  async stampPayrollCfdi(
    calculation: PayrollCalculation & { employee: EmployeePayroll },
    periodStartDate: string,
    periodEndDate: string,
    paymentDate: string,
    registroPatronal: string,
    expeditionPlace: string,
    metodoPago: string = 'PUE'
  ): Promise<PayrollCfdi> {
    const employee = calculation.employee;
    if (!employee) throw new Error('Datos del empleado no disponibles');

    const validationErrors = this.validateEmployeeData(employee);
    if (validationErrors.length > 0) {
      throw new Error(`Datos incompletos: ${validationErrors.join(', ')}`);
    }

    const totalPercepciones = Number(calculation.total_percepciones);
    const totalDeducciones = Number(calculation.total_deducciones);
    const subsidio = Number(calculation.subsidio_empleo) || 0;
    const regimeType = calculation.employee?.tipo_regimen_sat || '02';
    const effectiveSubsidio = regimeType === '02'
      ? (subsidio > 0 ? subsidio : 0.01)
      : subsidio;

    const subtotal = totalPercepciones + effectiveSubsidio;
    const descuento = totalDeducciones;
    const total = parseFloat((subtotal - descuento).toFixed(2));

    const config = await payrollConfigService.getConfig();
    if (!config) throw new Error('Configuracion patronal no establecida');

    const payrollComplement = this.buildPayrollComplement(
      calculation, employee, periodStartDate, periodEndDate, paymentDate, registroPatronal,
      config.rfc_patron
    );

    const folio = `N${calculation.period_id.slice(0, 8)}-${employee.employee_id || calculation.employee_id.slice(0, 6)}`;

    const cfdiRequest = this.buildCfdiRequest(
      employee, payrollComplement, expeditionPlace, metodoPago, folio
    );

    console.log('[CFDI Nomina] Enviando payload:', JSON.stringify(cfdiRequest, null, 2));

    const response = await this.makeRequest<any>('/3/cfdis', 'POST', cfdiRequest);

    console.log('[CFDI Nomina] Respuesta Facturama:', JSON.stringify(response, null, 2));

    if (!response.Id) {
      throw new Error('Facturama no devolvió un ID válido para el CFDI');
    }

    const cfdiUuid = response.Complement?.TaxStamp?.Uuid || null;
    if (!cfdiUuid) {
      console.warn('[CFDI Nomina] Facturama no devolvió UUID de timbre fiscal');
    }

    let pdfBase64: string | null = null;
    let xmlContent: string | null = null;
    try {
      const [pdfData, xmlData] = await Promise.all([
        this.fetchFileDirect(response.Id, 'pdf'),
        this.fetchFileDirect(response.Id, 'xml'),
      ]);
      pdfBase64 = pdfData;
      xmlContent = atob(xmlData);
    } catch (e) {
      console.warn('No se pudieron descargar PDF/XML tras timbrar:', e);
    }

    const { data: cfdiRecord, error } = await supabase
      .from('payroll_cfdis')
      .insert([{
        period_id: calculation.period_id,
        calculation_id: calculation.id,
        employee_id: calculation.employee_id,
        facturama_cfdi_id: response.Id,
        cfdi_uuid: cfdiUuid,
        cfdi_date: response.Date ? new Date(response.Date).toISOString() : new Date().toISOString(),
        subtotal,
        descuento,
        total,
        tipo_nomina: 'O',
        fecha_pago: paymentDate,
        fecha_inicial_pago: periodStartDate,
        fecha_final_pago: periodEndDate,
        num_dias_pagados: calculation.days_paid,
        total_percepciones: totalPercepciones,
        total_deducciones: totalDeducciones,
        total_otros_pagos: effectiveSubsidio,
        status: 'stamped',
        stamped_at: new Date().toISOString(),
        pdf_content: pdfBase64,
        xml_content: xmlContent,
      }])
      .select()
      .single();

    if (error) throw new Error(`Error al guardar CFDI: ${error.message}`);

    await supabase
      .from('payroll_calculations')
      .update({ status: 'stamped', cfdi_uuid: cfdiUuid, cfdi_stamped_at: new Date().toISOString() })
      .eq('id', calculation.id);

    return cfdiRecord;
  }

  async stampAllForPeriod(
    periodId: string,
    periodStartDate: string,
    periodEndDate: string,
    paymentDate: string,
    registroPatronal: string,
    expeditionPlace: string,
    metodoPago: string = 'PUE'
  ): Promise<{ success: number; errors: { employee: string; error: string }[] }> {
    const { data: calculations, error } = await supabase
      .from('payroll_calculations')
      .select('*, employee:employees(*)')
      .eq('period_id', periodId)
      .eq('status', 'calculated');

    if (error) throw new Error(`Error al cargar cálculos: ${error.message}`);
    if (!calculations || calculations.length === 0) throw new Error('No hay cálculos pendientes de timbrar');

    let success = 0;
    const errors: { employee: string; error: string }[] = [];

    for (const calc of calculations) {
      try {
        await this.stampPayrollCfdi(
          calc as any,
          periodStartDate, periodEndDate, paymentDate,
          registroPatronal, expeditionPlace, metodoPago
        );
        success++;
      } catch (err: any) {
        errors.push({ employee: calc.employee?.nombre || calc.employee_id, error: err.message });
      }
    }

    if (success > 0) {
      await supabase
        .from('payroll_periods')
        .update({ status: 'stamped', stamped_at: new Date().toISOString() })
        .eq('id', periodId);
    }

    return { success, errors };
  }

  async getCfdisForPeriod(periodId: string): Promise<PayrollCfdi[]> {
    const { data, error } = await supabase
      .from('payroll_cfdis')
      .select('*, employee:employees(nombre, rfc, employee_id)')
      .eq('period_id', periodId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Error al cargar CFDIs: ${error.message}`);
    return data || [];
  }

  async downloadCfdiPdf(facturamaCfdiId: string): Promise<Blob> {
    const { data: cfdi } = await supabase
      .from('payroll_cfdis')
      .select('pdf_content')
      .eq('facturama_cfdi_id', facturamaCfdiId)
      .maybeSingle();

    let base64Content: string;

    if (cfdi?.pdf_content) {
      base64Content = cfdi.pdf_content;
    } else {
      const remoteBase64 = await this.fetchFileDirect(facturamaCfdiId, 'pdf');
      base64Content = remoteBase64;

      await supabase
        .from('payroll_cfdis')
        .update({ pdf_content: base64Content })
        .eq('facturama_cfdi_id', facturamaCfdiId);
    }

    const binaryString = atob(base64Content);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Blob([bytes], { type: 'application/pdf' });
  }

  async downloadCfdiXml(facturamaCfdiId: string): Promise<string> {
    const { data: cfdi } = await supabase
      .from('payroll_cfdis')
      .select('xml_content')
      .eq('facturama_cfdi_id', facturamaCfdiId)
      .maybeSingle();

    if (cfdi?.xml_content) {
      return cfdi.xml_content;
    }

    const remoteBase64 = await this.fetchFileDirect(facturamaCfdiId, 'xml');
    const xmlContent = atob(remoteBase64);

    await supabase
      .from('payroll_cfdis')
      .update({ xml_content: xmlContent })
      .eq('facturama_cfdi_id', facturamaCfdiId);

    return xmlContent;
  }

  private async fetchFileDirect(cfdiId: string, format: 'pdf' | 'xml'): Promise<string> {
    const baseUrl = await this.getBaseUrl();
    const authHeader = await this.getAuthHeader();

    const downloadTypes = ['issuedLite', 'payroll', 'issued'];

    for (const type of downloadTypes) {
      const downloadUrl = `${baseUrl}/Cfdi/${format}/${type}/${cfdiId}`;
      console.log(`[CFDI Nomina] Intentando descarga: ${downloadUrl}`);

      const response = await fetch(downloadUrl, {
        headers: { 'Authorization': authHeader },
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`[CFDI Nomina] Descarga exitosa con tipo: ${type}`);
        return data.Content;
      }

      if (response.status === 404) {
        console.log(`[CFDI Nomina] 404 con tipo "${type}", intentando siguiente...`);
        continue;
      }

      const errorBody = await response.text().catch(() => '');
      throw new Error(`Error al descargar de Facturama (${response.status}): ${errorBody}`);
    }

    throw new Error(
      'No se pudo descargar el archivo de Facturama. Verifica que el CFDI exista en tu cuenta e intenta de nuevo.'
    );
  }

  async sendCfdiByEmail(
    facturamaCfdiId: string,
    recipientEmail: string,
    ccEmail: string | null,
    employeeName: string
  ): Promise<void> {
    const pdfBlob = await this.downloadCfdiPdf(facturamaCfdiId);
    const xmlText = await this.downloadCfdiXml(facturamaCfdiId);

    const htmlBody = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#f3f4f6;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 25px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#0d9488 0%,#0f766e 100%);padding:48px 32px;text-align:center;">
            <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">Recibo de N&oacute;mina</h1>
            <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.9);">CFDI de N&oacute;mina 1.2</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px 32px;">
            <p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;">
              Estimado(a) <strong>${employeeName}</strong>, adjunto encontrar&aacute;s tu recibo de n&oacute;mina (CFDI).
            </p>
            <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.6;">
              Se adjuntan los archivos PDF y XML de tu comprobante fiscal. Gu&aacute;rdalos para tus registros.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f9fafb;padding:24px 32px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">&copy; ${new Date().getFullYear()} Recibo generado autom&aacute;ticamente.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    await mailgunService.sendEmail({
      to: recipientEmail,
      cc: ccEmail || undefined,
      subject: `Recibo de Nomina - ${employeeName}`,
      html: htmlBody,
      attachments: [
        {
          filename: `Recibo-Nomina-${employeeName.replace(/\s+/g, '-')}.pdf`,
          data: pdfBlob,
          contentType: 'application/pdf',
        },
        {
          filename: `Recibo-Nomina-${employeeName.replace(/\s+/g, '-')}.xml`,
          data: xmlText,
          contentType: 'application/xml',
        },
      ],
    });
  }

  async cancelCfdi(cfdiId: string, motive: string): Promise<void> {
    const { data: cfdi, error: fetchError } = await supabase
      .from('payroll_cfdis')
      .select('*')
      .eq('id', cfdiId)
      .single();

    if (fetchError) throw new Error('CFDI no encontrado');
    if (!cfdi.facturama_cfdi_id) throw new Error('No hay ID de Facturama asociado');

    await this.makeRequest(`/api-lite/cfdis/${cfdi.facturama_cfdi_id}?motive=${motive}`, 'DELETE');

    await supabase
      .from('payroll_cfdis')
      .update({
        status: 'cancelled',
        cancellation_status: 'cancelled',
        cancellation_date: new Date().toISOString(),
        cancellation_motive: motive,
      })
      .eq('id', cfdiId);
  }

  private buildCfdiRequest(
    employee: EmployeePayroll,
    payrollComplement: any,
    expeditionPlace: string,
    metodoPago: string,
    folio?: string
  ): any {
    return {
      NameId: '1',
      Folio: folio || undefined,
      CfdiType: 'N',
      PaymentMethod: metodoPago,
      ExpeditionPlace: expeditionPlace,
      Receiver: {
        Rfc: employee.rfc,
        Name: employee.nombre,
        CfdiUse: 'CN01',
        FiscalRegime: employee.regimen_fiscal || '605',
        TaxZipCode: employee.codigo_postal,
      },
      Complemento: {
        Payroll: payrollComplement,
      },
    };
  }


  async buildPayrollCfdiPayloadPreview(
    calculation: PayrollCalculation & { employee: EmployeePayroll },
    periodStartDate: string,
    periodEndDate: string,
    paymentDate: string,
    registroPatronal: string,
    expeditionPlace: string,
    metodoPago: string = 'PUE'
  ): Promise<any> {
    const employee = calculation.employee;
    if (!employee) throw new Error('Datos del empleado no disponibles');

    const config = await payrollConfigService.getConfig();
    if (!config) throw new Error('Configuracion patronal no establecida');

    const payrollComplement = this.buildPayrollComplement(
      calculation, employee, periodStartDate, periodEndDate, paymentDate, registroPatronal,
      config.rfc_patron
    );

    const folio = `N${calculation.period_id.slice(0, 8)}-${employee.employee_id || calculation.employee_id.slice(0, 6)}`;

    return this.buildCfdiRequest(employee, payrollComplement, expeditionPlace, metodoPago, folio);
  }

  private buildPayrollComplement(
    calc: PayrollCalculation,
    emp: EmployeePayroll,
    startDate: string,
    endDate: string,
    paymentDate: string,
    registroPatronal: string,
    issuerRfc?: string
  ): any {
    const perceptions = [];
    if (Number(calc.sueldo) > 0) {
      perceptions.push({ PerceptionType: '001', Code: '00100', Description: 'Sueldo', TaxedAmount: Number(calc.sueldo), ExemptAmount: 0 });
    }
    if (Number(calc.horas_extra_dobles) > 0) {
      perceptions.push({ PerceptionType: '019', Code: '00190', Description: 'Horas extra dobles', TaxedAmount: Number(calc.horas_extra_dobles), ExemptAmount: 0 });
    }
    if (Number(calc.horas_extra_triples) > 0) {
      perceptions.push({ PerceptionType: '019', Code: '00191', Description: 'Horas extra triples', TaxedAmount: Number(calc.horas_extra_triples), ExemptAmount: 0 });
    }
    if (Number(calc.prima_dominical) > 0) {
      perceptions.push({ PerceptionType: '020', Code: '00200', Description: 'Prima dominical', TaxedAmount: Number(calc.prima_dominical), ExemptAmount: 0 });
    }
    if (Number(calc.vacaciones) > 0) {
      perceptions.push({ PerceptionType: '001', Code: '00101', Description: 'Vacaciones', TaxedAmount: Number(calc.vacaciones), ExemptAmount: 0 });
    }
    if (Number(calc.prima_vacacional) > 0) {
      perceptions.push({ PerceptionType: '021', Code: '00210', Description: 'Prima vacacional', TaxedAmount: 0, ExemptAmount: Number(calc.prima_vacacional) });
    }
    if (Number(calc.aguinaldo) > 0) {
      perceptions.push({ PerceptionType: '002', Code: '00200', Description: 'Aguinaldo', TaxedAmount: Number(calc.aguinaldo), ExemptAmount: 0 });
    }

    const deductions = [];
    if (Number(calc.imss_empleado) > 0) {
      deductions.push({ DeduccionType: '001', Code: '00100', Description: 'Seguridad Social', Amount: Number(calc.imss_empleado) });
    }
    if (Number(calc.isr_retenido) > 0) {
      deductions.push({ DeduccionType: '002', Code: '00200', Description: 'ISR', Amount: Number(calc.isr_retenido) });
    }

    const otherPayments = [];
    const subsidio = Number(calc.subsidio_empleo) || 0;
    const regimeType = emp.tipo_regimen_sat || '02';
    if (regimeType === '02') {
      const subsidioAmount = subsidio > 0 ? subsidio : 0.01;
      otherPayments.push({
        OtherPaymentType: '002',
        Code: '00200',
        Description: 'Subsidio para el empleo',
        Amount: subsidioAmount,
        EmploymentSubsidy: { Amount: subsidioAmount },
      });
    } else if (subsidio > 0) {
      otherPayments.push({
        OtherPaymentType: '002',
        Code: '00200',
        Description: 'Subsidio para el empleo',
        Amount: subsidio,
        EmploymentSubsidy: { Amount: subsidio },
      });
    }

    const contractType = TIPO_CONTRATO_MAP[emp.tipo_contrato] || '01';
    const journeyType = TIPO_JORNADA_MAP[emp.tipo_jornada] || '01';
    const positionRisk = RIESGO_PUESTO_MAP[emp.riesgo_puesto] || '2';
    const federalEntityKey = this.mapEntidadFederativa(emp.entidad_federativa) || 'CMX';
    const frequencyPayment = PERIODICIDAD_MAP[emp.periodicidad_pago] || '04';

    const employeeNode: any = {
      Curp: emp.curp,
      SocialSecurityNumber: emp.nss || '',
      StartDateLaborRelations: emp.fecha_ingreso || '2024-01-01',
      ContractType: contractType,
      RegimeType: regimeType,
      Unionized: emp.sindicalizado === true,
      TypeOfJourney: journeyType,
      EmployeeNumber: emp.employee_id || '',
      PositionRisk: positionRisk,
      FrequencyPayment: frequencyPayment,
      BaseSalary: Number(calc.sdi),
      DailySalary: Number(calc.sdi),
      FederalEntityKey: federalEntityKey,
    };

    if (emp.departamento) employeeNode.Department = emp.departamento;
    if (emp.puesto) employeeNode.Position = emp.puesto;

    if (emp.clabe_interbancaria && emp.clabe_interbancaria.length === 18) {
      employeeNode.BankAccount = emp.clabe_interbancaria;
    } else if (emp.numero_cuenta && emp.numero_cuenta.length > 0) {
      employeeNode.BankAccount = emp.numero_cuenta;
      if (emp.banco_codigo_sat) employeeNode.Bank = emp.banco_codigo_sat;
    }

    const payroll: any = {
      Type: 'O',
      PaymentDate: paymentDate,
      InitialPaymentDate: startDate,
      FinalPaymentDate: endDate,
      DaysPaid: calc.days_paid,
      Issuer: {
        EmployerRegistration: registroPatronal,
        FromEmployerRfc: issuerRfc,
      },
      Employee: employeeNode,
      Perceptions: {
        Details: perceptions,
      },
      Deductions: {
        Details: deductions,
      },
    };

    if (otherPayments.length > 0) {
      payroll.OtherPayments = otherPayments;
    }

    return payroll;
  }

  async resetForRestamp(calculationId: string): Promise<void> {
    await supabase
      .from('payroll_cfdis')
      .delete()
      .eq('calculation_id', calculationId);

    await supabase
      .from('payroll_calculations')
      .update({ status: 'calculated', cfdi_uuid: null, cfdi_stamped_at: null })
      .eq('id', calculationId);
  }
}

export const cfdiNominaService = new CfdiNominaService();
