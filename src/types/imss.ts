export interface IDSECredential {
  id: string;
  is_active: boolean;
  credential_type: 'efirma' | 'pfx' | 'npie';
  registro_patronal: string;
  npie_usuario: string | null;
  npie_password_encrypted: string | null;
  certificate_file_path: string | null;
  certificate_serial: string | null;
  certificate_valid_from: string | null;
  certificate_valid_to: string | null;
  private_key_file_path: string | null;
  pfx_file_path: string | null;
  pfx_password_encrypted: string | null;
  last_used_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type IMSSMovementType = 'alta' | 'baja' | 'modificacion_salario' | 'reingreso';

export interface IMSSMovement {
  id: string;
  batch_id: string | null;
  employee_id: string;
  movement_type: IMSSMovementType;
  effective_date: string;
  nss: string;
  curp: string;
  employee_name: string;
  sdi: number;
  sdi_anterior: number | null;
  tipo_trabajador: string;
  tipo_salario: string;
  jornada_reducida: string | null;
  umf: string | null;
  status: 'pending' | 'queued' | 'submitted' | 'accepted' | 'rejected' | 'error';
  response_code: string | null;
  response_message: string | null;
  acuse_individual: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  employee?: { nombre: string; employee_id: string };
}

export interface IMSSMovementBatch {
  id: string;
  batch_number: string | null;
  registro_patronal: string;
  submission_date: string | null;
  status: 'pending' | 'submitted' | 'completed' | 'partial' | 'error';
  total_movements: number;
  accepted_count: number;
  rejected_count: number;
  acuse_xml: string | null;
  acuse_number: string | null;
  error_message: string | null;
  response_raw: string | null;
  submitted_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  movements?: IMSSMovement[];
}

export interface IMSSMovementFormData {
  employee_id: string;
  movement_type: IMSSMovementType;
  effective_date: string;
  sdi: number;
  sdi_anterior?: number;
  tipo_trabajador?: string;
  tipo_salario?: string;
  jornada_reducida?: string;
  umf?: string;
  notes?: string;
}

export interface SIPAREReconciliation {
  id: string;
  periodo_bimestre: number;
  periodo_anio: number;
  registro_patronal: string;
  linea_captura: string | null;
  linea_captura_fecha_limite: string | null;
  monto_imss_calculado: number;
  monto_rcv_calculado: number;
  monto_infonavit_calculado: number;
  monto_total_calculado: number;
  monto_sipare: number | null;
  monto_recargos: number;
  monto_actualizacion: number;
  monto_total_pagar: number | null;
  diferencia: number | null;
  reconciled: boolean;
  reconciliation_notes: string | null;
  sua_file_content: string | null;
  sua_file_generated_at: string | null;
  sipare_pdf_url: string | null;
  status: 'pending' | 'calculated' | 'reconciled' | 'paid';
  paid_at: string | null;
  payment_reference: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaptureLineData {
  referencia_pago: string;
  registro_patronal: string;
  periodo: string;
  monto: number;
  recargos: number;
  actualizacion: number;
  total: number;
  fecha_limite: string;
}
