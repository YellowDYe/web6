export interface PayrollConfig {
  id: string;
  is_active: boolean;
  registro_patronal: string;
  razon_social: string;
  rfc_patron: string;
  entidad_federativa: string;
  codigo_postal: string;
  regimen_fiscal: string;
  clase_riesgo: string;
  prima_riesgo: number;
  uma_diario: number;
  salario_minimo_diario: number;
  anio_fiscal: number;
  periodicidad_default: string;
  dias_aguinaldo: number;
  dias_vacaciones_primer_anio: number;
  prima_vacacional_porcentaje: number;
  infonavit_porcentaje: number;
  ceav_patron_porcentaje: number;
  isn_porcentaje: number;
  metodo_pago: string;
  forma_pago: string;
  cfdi_cc_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface PayrollPeriod {
  id: string;
  period_number: number;
  period_year: number;
  period_type: string;
  start_date: string;
  end_date: string;
  payment_date: string;
  status: 'open' | 'calculated' | 'stamped' | 'closed';
  total_employees: number;
  total_gross: number;
  total_deductions: number;
  total_net: number;
  total_employer_cost: number;
  notes: string | null;
  calculated_at: string | null;
  stamped_at: string | null;
  closed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PayrollCalculation {
  id: string;
  period_id: string;
  employee_id: string;
  days_worked: number;
  days_paid: number;
  salario_base_diario: number;
  sdi: number;
  // Perceptions
  sueldo: number;
  horas_extra_dobles: number;
  horas_extra_triples: number;
  prima_dominical: number;
  vacaciones: number;
  prima_vacacional: number;
  aguinaldo: number;
  ptu: number;
  bonos: number;
  comisiones: number;
  otras_percepciones: number;
  total_percepciones: number;
  // Deductions
  imss_empleado: number;
  isr_retenido: number;
  subsidio_empleo: number;
  isr_antes_subsidio: number;
  infonavit_empleado: number;
  pension_alimenticia: number;
  otras_deducciones: number;
  total_deducciones: number;
  // Employer costs
  imss_patron: number;
  infonavit_patron: number;
  rcv_patron: number;
  impuesto_sobre_nomina: number;
  total_costo_patron: number;
  // Net
  total_neto: number;
  // IMSS breakdown
  imss_eym_patron: number;
  imss_eym_empleado: number;
  imss_iv_patron: number;
  imss_iv_empleado: number;
  imss_rt_patron: number;
  imss_rcv_patron: number;
  imss_rcv_empleado: number;
  imss_guarderia_patron: number;
  // Status
  status: 'calculated' | 'stamped' | 'cancelled';
  cfdi_uuid: string | null;
  cfdi_stamped_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  employee?: EmployeePayroll;
}

export type IncidenceType =
  | 'falta'
  | 'incapacidad_general'
  | 'incapacidad_riesgo_trabajo'
  | 'incapacidad_maternidad'
  | 'vacaciones'
  | 'horas_extra'
  | 'prima_dominical'
  | 'permiso_con_goce'
  | 'permiso_sin_goce'
  | 'suspension';

export interface PayrollIncidence {
  id: string;
  employee_id: string;
  period_id: string | null;
  tipo: IncidenceType;
  fecha_inicio: string;
  fecha_fin: string | null;
  dias: number;
  horas: number | null;
  monto: number | null;
  descripcion: string | null;
  folio_incapacidad: string | null;
  tipo_incapacidad: string | null;
  rama_incapacidad: string | null;
  porcentaje_incapacidad: number;
  status: 'active' | 'cancelled';
  created_at: string;
  updated_at: string;
  // Joined data
  employee?: EmployeePayroll;
}

export interface EmployeePayroll {
  id: string;
  employee_id: string;
  nombre: string;
  rfc: string;
  curp: string;
  nss: string | null;
  email: string;
  codigo_postal: string;
  puesto: string;
  departamento: string | null;
  tipo_contratacion: string;
  tipo_jornada: string;
  horas_jornada: number;
  dias_jornada_semana: number;
  tipo_contrato: string;
  periodicidad_pago: string;
  regimen_fiscal: string | null;
  regimen_contratacion_sat: string;
  tipo_regimen_sat: string;
  fecha_ingreso: string | null;
  fecha_antiguedad: string | null;
  salario_base_diario: number | null;
  sdi: number | null;
  factor_integracion: number;
  sueldo_bruto: number;
  banco: string;
  banco_codigo_sat: string | null;
  clabe_interbancaria: string;
  numero_cuenta: string | null;
  registro_patronal: string | null;
  riesgo_puesto: string;
  entidad_federativa: string | null;
  sindicalizado: boolean;
  is_active: boolean;
}

export interface ISRTableRow {
  limite_inferior: number;
  limite_superior: number;
  cuota_fija: number;
  tasa_excedente: number;
}

export interface SubsidioTableRow {
  desde: number;
  hasta: number;
  subsidio: number;
}

export interface IMSSRates {
  // Enfermedades y Maternidad
  eym_cuota_fija_patron: number;
  eym_excedente_patron: number;
  eym_excedente_empleado: number;
  eym_prestaciones_patron: number;
  eym_prestaciones_empleado: number;
  eym_gastos_medicos_patron: number;
  eym_gastos_medicos_empleado: number;
  // Invalidez y Vida
  iv_patron: number;
  iv_empleado: number;
  // Riesgo de Trabajo (depends on company prima)
  rt_patron: number;
  // Guarderias y Prestaciones Sociales
  guarderia_patron: number;
  // Retiro
  retiro_patron: number;
  // Cesantia en Edad Avanzada y Vejez
  ceav_patron: number;
  ceav_empleado: number;
  // INFONAVIT
  infonavit_patron: number;
}

export interface PayrollCalculationInput {
  employee: EmployeePayroll;
  days_worked: number;
  days_paid: number;
  jornada_factor: number;
  incidences: PayrollIncidence[];
  config: PayrollConfig;
}

export interface PayrollCalculationResult {
  perceptions: {
    sueldo: number;
    horas_extra_dobles: number;
    horas_extra_triples: number;
    prima_dominical: number;
    vacaciones: number;
    prima_vacacional: number;
    aguinaldo: number;
    ptu: number;
    bonos: number;
    comisiones: number;
    otras_percepciones: number;
    total: number;
  };
  deductions: {
    imss_empleado: number;
    isr_retenido: number;
    isr_antes_subsidio: number;
    subsidio_empleo: number;
    infonavit_empleado: number;
    pension_alimenticia: number;
    otras_deducciones: number;
    total: number;
  };
  employer_costs: {
    imss_patron: number;
    infonavit_patron: number;
    rcv_patron: number;
    impuesto_sobre_nomina: number;
    total: number;
  };
  imss_breakdown: {
    eym_patron: number;
    eym_empleado: number;
    iv_patron: number;
    iv_empleado: number;
    rt_patron: number;
    rcv_patron: number;
    rcv_empleado: number;
    guarderia_patron: number;
  };
  total_neto: number;
}
