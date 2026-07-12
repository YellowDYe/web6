import { supabase } from '../config/supabase';
import { IMSSMovement, IMSSMovementBatch, IMSSMovementFormData, IDSECredential } from '../types/imss';
import { EmployeePayroll } from '../types/payroll';

class IMSSService {
  // Credential Management
  async getCredentials(): Promise<IDSECredential[]> {
    const { data, error } = await supabase
      .from('idse_credentials')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Error al cargar credenciales IDSE: ${error.message}`);
    return data || [];
  }

  async getActiveCredential(): Promise<IDSECredential | null> {
    const { data, error } = await supabase
      .from('idse_credentials')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw new Error(`Error al cargar credencial activa: ${error.message}`);
    return data;
  }

  async saveCredential(credential: Partial<IDSECredential>): Promise<IDSECredential> {
    if (credential.id) {
      const { data, error } = await supabase
        .from('idse_credentials')
        .update({ ...credential, updated_at: new Date().toISOString() })
        .eq('id', credential.id)
        .select()
        .single();

      if (error) throw new Error(`Error al actualizar credencial: ${error.message}`);
      return data;
    }

    const { data, error } = await supabase
      .from('idse_credentials')
      .insert([credential])
      .select()
      .single();

    if (error) throw new Error(`Error al crear credencial: ${error.message}`);
    return data;
  }

  // Movement Management
  async getMovements(status?: string): Promise<IMSSMovement[]> {
    let query = supabase
      .from('imss_movements')
      .select('*, employee:employees(nombre, employee_id)')
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw new Error(`Error al cargar movimientos IMSS: ${error.message}`);
    return data || [];
  }

  async createMovement(formData: IMSSMovementFormData): Promise<IMSSMovement> {
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('*')
      .eq('id', formData.employee_id)
      .single();

    if (empError || !employee) throw new Error('Empleado no encontrado');
    if (!employee.nss) throw new Error(`El empleado ${employee.nombre} no tiene NSS registrado`);
    if (!employee.curp) throw new Error(`El empleado ${employee.nombre} no tiene CURP registrado`);

    const movementData = {
      employee_id: formData.employee_id,
      movement_type: formData.movement_type,
      effective_date: formData.effective_date,
      nss: employee.nss,
      curp: employee.curp,
      employee_name: employee.nombre,
      sdi: formData.sdi,
      sdi_anterior: formData.sdi_anterior || null,
      tipo_trabajador: formData.tipo_trabajador || '1',
      tipo_salario: formData.tipo_salario || '0',
      jornada_reducida: formData.jornada_reducida || null,
      umf: formData.umf || null,
      status: 'pending',
      notes: formData.notes || null,
    };

    const { data, error } = await supabase
      .from('imss_movements')
      .insert([movementData])
      .select()
      .single();

    if (error) throw new Error(`Error al crear movimiento: ${error.message}`);
    return data;
  }

  async createMovementFromEmployee(employee: EmployeePayroll, type: 'alta' | 'baja' | 'modificacion_salario', effectiveDate: string, newSdi?: number): Promise<IMSSMovement> {
    return this.createMovement({
      employee_id: employee.id,
      movement_type: type,
      effective_date: effectiveDate,
      sdi: newSdi || employee.sdi || 0,
      sdi_anterior: type === 'modificacion_salario' ? (employee.sdi || undefined) : undefined,
    });
  }

  async deleteMovement(id: string): Promise<void> {
    const { error } = await supabase
      .from('imss_movements')
      .delete()
      .eq('id', id)
      .eq('status', 'pending');

    if (error) throw new Error(`Error al eliminar movimiento: ${error.message}`);
  }

  // Batch Management
  async getBatches(): Promise<IMSSMovementBatch[]> {
    const { data, error } = await supabase
      .from('imss_movement_batches')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Error al cargar lotes: ${error.message}`);
    return data || [];
  }

  async createBatchFromPending(registroPatronal: string): Promise<IMSSMovementBatch> {
    const pendingMovements = await this.getMovements('pending');
    if (pendingMovements.length === 0) throw new Error('No hay movimientos pendientes');

    const { data: batch, error: batchError } = await supabase
      .from('imss_movement_batches')
      .insert([{
        registro_patronal: registroPatronal,
        status: 'pending',
        total_movements: pendingMovements.length,
      }])
      .select()
      .single();

    if (batchError) throw new Error(`Error al crear lote: ${batchError.message}`);

    // Link movements to batch
    const ids = pendingMovements.map(m => m.id);
    await supabase
      .from('imss_movements')
      .update({ batch_id: batch.id, status: 'queued' })
      .in('id', ids);

    return batch;
  }

  async submitBatch(batchId: string): Promise<IMSSMovementBatch> {
    const credential = await this.getActiveCredential();
    if (!credential) throw new Error('No hay credencial IDSE activa configurada');

    const { data: movements, error: movError } = await supabase
      .from('imss_movements')
      .select('*')
      .eq('batch_id', batchId)
      .eq('status', 'queued');

    if (movError) throw new Error(`Error al cargar movimientos del lote: ${movError.message}`);
    if (!movements || movements.length === 0) throw new Error('No hay movimientos en cola para este lote');

    // Format IDSE payload (fixed-width text records)
    const payload = this.formatIDSEPayload(movements, credential.registro_patronal);

    // Submit to IMSS web service
    const result = await this.submitToIMSS(payload, credential);

    // Update batch with result
    const batchUpdate = {
      status: result.success ? 'completed' : 'error',
      submission_date: new Date().toISOString(),
      batch_number: result.batchNumber || null,
      acuse_xml: result.acuseXml || null,
      acuse_number: result.acuseNumber || null,
      error_message: result.errorMessage || null,
      response_raw: result.rawResponse || null,
      accepted_count: result.accepted || 0,
      rejected_count: result.rejected || 0,
    };

    const { data: updatedBatch, error: updateError } = await supabase
      .from('imss_movement_batches')
      .update(batchUpdate)
      .eq('id', batchId)
      .select()
      .single();

    if (updateError) throw new Error(`Error al actualizar lote: ${updateError.message}`);

    // Update individual movement statuses
    if (result.success) {
      await supabase
        .from('imss_movements')
        .update({ status: 'submitted' })
        .eq('batch_id', batchId);
    }

    // Update credential last_used_at
    await supabase
      .from('idse_credentials')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', credential.id);

    return updatedBatch;
  }

  async generateBatchFile(batchId: string): Promise<string> {
    const { data: batch, error: batchError } = await supabase
      .from('imss_movement_batches')
      .select('*')
      .eq('id', batchId)
      .single();

    if (batchError || !batch) throw new Error('Lote no encontrado');

    const { data: movements, error: movError } = await supabase
      .from('imss_movements')
      .select('*')
      .eq('batch_id', batchId);

    if (movError) throw new Error(`Error al cargar movimientos: ${movError.message}`);
    if (!movements || movements.length === 0) throw new Error('No hay movimientos en este lote');

    const content = this.formatIDSEPayload(movements, batch.registro_patronal);

    await supabase
      .from('imss_movement_batches')
      .update({ archivo_txt_generado: content, updated_at: new Date().toISOString() })
      .eq('id', batchId);

    return content;
  }

  async uploadAcuseFile(batchId: string, acuseContent: string): Promise<{ accepted: number; rejected: number }> {
    const results = this.parseAcuseFile(acuseContent);

    let accepted = 0;
    let rejected = 0;

    for (const result of results) {
      const status = result.accepted ? 'accepted' : 'rejected';
      if (result.accepted) accepted++;
      else rejected++;

      await supabase
        .from('imss_movements')
        .update({
          status,
          response_code: result.code || null,
          response_message: result.message || null,
          updated_at: new Date().toISOString(),
        })
        .eq('batch_id', batchId)
        .eq('nss', result.nss);
    }

    await supabase
      .from('imss_movement_batches')
      .update({
        status: 'completed',
        accepted_count: accepted,
        rejected_count: rejected,
        acuse_xml: acuseContent,
        archivo_acuse_raw: acuseContent,
        fecha_acuse_upload: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', batchId);

    return { accepted, rejected };
  }

  private parseAcuseFile(content: string): Array<{ nss: string; accepted: boolean; code?: string; message?: string }> {
    const lines = content.split('\n').filter(l => l.trim().length > 0);
    const results: Array<{ nss: string; accepted: boolean; code?: string; message?: string }> = [];

    for (const line of lines) {
      if (line.startsWith('H') || line.startsWith('T')) continue;

      if (line.includes('|')) {
        const fields = line.split('|');
        if (fields.length >= 3) {
          const nss = fields[0]?.trim() || '';
          const code = fields[1]?.trim() || '';
          const accepted = code === '0' || code === '00' || code.toLowerCase() === 'ok';
          results.push({ nss, accepted, code, message: fields[2]?.trim() });
        }
      } else if (line.length >= 15) {
        const nss = line.substring(0, 11).trim();
        const code = line.substring(11, 14).trim();
        const accepted = code === '000' || code === '00';
        const message = line.substring(14).trim();
        if (/^\d{10,11}$/.test(nss)) {
          results.push({ nss, accepted, code, message });
        }
      }
    }

    return results;
  }

  downloadFile(content: string, fileName: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private formatIDSEPayload(movements: IMSSMovement[], registroPatronal: string): string {
    const lines: string[] = [];

    for (const mov of movements) {
      const typeCode = this.getMovementTypeCode(mov.movement_type);
      const nss = (mov.nss || '').padEnd(11, ' ');
      const curp = (mov.curp || '').padEnd(18, ' ');
      const name = (mov.employee_name || '').substring(0, 50).padEnd(50, ' ');
      const sdi = (mov.sdi * 100).toFixed(0).padStart(7, '0');
      const date = mov.effective_date.replace(/-/g, '');
      const tipoTrab = (mov.tipo_trabajador || '1').padStart(1, '0');
      const tipoSal = (mov.tipo_salario || '0').padStart(1, '0');
      const regPatronal = registroPatronal.padEnd(11, ' ');

      lines.push(`${typeCode}${regPatronal}${nss}${curp}${name}${sdi}${date}${tipoTrab}${tipoSal}`);
    }

    return lines.join('\n');
  }

  private getMovementTypeCode(type: string): string {
    const codes: Record<string, string> = {
      'alta': '08',
      'baja': '02',
      'modificacion_salario': '07',
      'reingreso': '08',
    };
    return codes[type] || '08';
  }

  private async submitToIMSS(
    payload: string,
    credential: IDSECredential
  ): Promise<{
    success: boolean;
    batchNumber?: string;
    acuseXml?: string;
    acuseNumber?: string;
    errorMessage?: string;
    rawResponse?: string;
    accepted?: number;
    rejected?: number;
  }> {
    // Real IMSS WS-Security SOAP submission
    // This calls the Supabase Edge Function which handles the actual SOAP/WS-Security call
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/imss-movement-submit`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payload,
          credential_id: credential.id,
          registro_patronal: credential.registro_patronal,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          errorMessage: result.error || `Error ${response.status}`,
          rawResponse: JSON.stringify(result),
        };
      }

      return {
        success: true,
        batchNumber: result.batch_number,
        acuseXml: result.acuse_xml,
        acuseNumber: result.acuse_number,
        rawResponse: JSON.stringify(result),
        accepted: result.accepted,
        rejected: result.rejected,
      };
    } catch (err: any) {
      return {
        success: false,
        errorMessage: err.message || 'Error de conexión con IMSS',
      };
    }
  }
}

export const imssService = new IMSSService();
