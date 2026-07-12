export interface PayrollCfdi {
  id: string;
  period_id: string | null;
  calculation_id: string | null;
  employee_id: string;
  facturama_cfdi_id: string | null;
  cfdi_uuid: string | null;
  cfdi_serie: string | null;
  cfdi_folio: string | null;
  cfdi_date: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  tipo_nomina: 'O' | 'E';
  fecha_pago: string;
  fecha_inicial_pago: string;
  fecha_final_pago: string;
  num_dias_pagados: number;
  total_percepciones: number;
  total_deducciones: number;
  total_otros_pagos: number;
  status: 'pending' | 'stamped' | 'cancelled' | 'error';
  cancellation_status: string | null;
  cancellation_date: string | null;
  cancellation_motive: string | null;
  xml_content: string | null;
  pdf_content: string | null;
  pdf_url: string | null;
  error_message: string | null;
  stamped_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  employee?: { nombre: string; rfc: string; employee_id: string };
}

export interface NominaPerception {
  TipoPercepcion: string;
  Clave: string;
  Concepto: string;
  ImporteGravado: number;
  ImporteExento: number;
}

export interface NominaDeduction {
  TipoDeduccion: string;
  Clave: string;
  Concepto: string;
  Importe: number;
}

export interface NominaOtroPago {
  TipoOtroPago: string;
  Clave: string;
  Concepto: string;
  Importe: number;
  SubsidioAlEmpleo?: { SubsidioCausado: number };
}

export interface NominaComplement {
  Version: '1.2';
  TipoNomina: 'O' | 'E';
  FechaPago: string;
  FechaInicialPago: string;
  FechaFinalPago: string;
  NumDiasPagados: number;
  TotalPercepciones: number;
  TotalDeducciones: number;
  TotalOtrosPagos: number;
  Emisor: {
    RegistroPatronal: string;
    RfcPatronOrigen?: string;
  };
  Receptor: {
    Curp: string;
    NumSeguridadSocial: string;
    FechaInicioRelLaboral: string;
    Antigüedad: string;
    TipoContrato: string;
    Sindicalizado: string;
    TipoJornada: string;
    TipoRegimen: string;
    NumEmpleado: string;
    Departamento?: string;
    Puesto?: string;
    RiesgoDelPuesto: string;
    PeriodicidadPago: string;
    Banco?: string;
    CuentaBancaria?: string;
    SalarioBaseCotApor: number;
    SalarioDiarioIntegrado: number;
    ClaveEntFed: string;
  };
  Percepciones: {
    TotalSueldos: number;
    TotalGravado: number;
    TotalExento: number;
    Percepcion: NominaPerception[];
  };
  Deducciones: {
    TotalOtrasDeducciones: number;
    TotalImpuestosRetenidos: number;
    Deduccion: NominaDeduction[];
  };
  OtrosPagos?: {
    OtroPago: NominaOtroPago[];
  };
}

export interface CfdiNominaRequest {
  CfdiType: 'N';
  NameId: string;
  Currency: 'MXN';
  ExpeditionPlace: string;
  PaymentForm: '99';
  PaymentMethod: 'PUE';
  Receiver: {
    Rfc: string;
    Name: string;
    CfdiUse: 'CN01';
    FiscalRegime: string;
    TaxZipCode: string;
  };
  Complemento: {
    NominaComplemento: NominaComplement;
  };
  Items: CfdiNominaItem[];
}

export interface CfdiNominaItem {
  ProductCode: string;
  IdentificationNumber: string;
  Description: string;
  Unit: string;
  UnitCode: string;
  UnitPrice: number;
  Quantity: number;
  Subtotal: number;
  Discount: number;
  Total: number;
  TaxObject: '01';
}

// SAT catalog codes for Nomina
export const SAT_PERCEPTION_TYPES = {
  '001': 'Sueldos, Salarios, Rayas y Jornales',
  '002': 'Gratificación Anual (Aguinaldo)',
  '003': 'Participación de los Trabajadores en las Utilidades PTU',
  '004': 'Reembolsos de Gastos Médicos Dentales y Hospitalarios',
  '005': 'Fondos de Ahorro',
  '006': 'Caja de ahorro',
  '019': 'Horas extra',
  '020': 'Prima dominical',
  '021': 'Prima vacacional',
  '022': 'Prima por antigüedad',
  '023': 'Pagos por separación',
  '024': 'Seguro de retiro',
  '025': 'Indemnizaciones',
  '039': 'Jubilaciones, pensiones o haberes de retiro',
  '044': 'Jubilaciones, pensiones o haberes de retiro parciales',
  '045': 'Ingresos en acciones o títulos valor',
  '046': 'Ingresos asimilados a salarios',
} as const;

export const SAT_DEDUCTION_TYPES = {
  '001': 'Seguro social',
  '002': 'ISR',
  '003': 'Aportaciones a retiro, cesantía',
  '004': 'Otros',
  '005': 'Aportaciones a Fondo de vivienda',
  '006': 'Descuento por incapacidad',
  '007': 'Pensión alimenticia',
  '008': 'Renta',
  '009': 'Préstamos provenientes del Fondo Nacional de la Vivienda',
  '010': 'Pago por crédito de vivienda',
  '012': 'Anticipo de salarios',
  '013': 'Pagos hechos con exceso al trabajador',
  '014': 'Errores',
} as const;

export const SAT_OTRO_PAGO_TYPES = {
  '001': 'Reintegro de ISR pagado en exceso',
  '002': 'Subsidio para el empleo',
  '003': 'Viáticos',
  '004': 'Aplicación de saldo a favor por compensación anual',
  '005': 'Reintegro de ISR retenido en exceso de ejercicio anterior',
  '999': 'Pagos distintos a los listados',
} as const;
