import { supabase } from '../config/supabase';
import { PayrollPeriod, PayrollCalculation, PayrollIncidence, EmployeePayroll } from '../types/payroll';
import { payrollConfigService } from './payrollConfigService';
import { payrollCalculationService } from './payrollCalculationService';

class PayrollService {
  // Period Management
  async getPeriods(year?: number): Promise<PayrollPeriod[]> {
    let query = supabase
      .from('payroll_periods')
      .select('*')
      .order('period_year', { ascending: false })
      .order('period_number', { ascending: false });

    if (year) {
      query = query.eq('period_year', year);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Error al cargar periodos: ${error.message}`);
    return data || [];
  }

  async getPeriodById(id: string): Promise<PayrollPeriod | null> {
    const { data, error } = await supabase
      .from('payroll_periods')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Error al cargar periodo: ${error.message}`);
    return data;
  }

  async createPeriod(period: Partial<PayrollPeriod>): Promise<PayrollPeriod> {
    const { data, error } = await supabase
      .from('payroll_periods')
      .insert([period])
      .select()
      .single();

    if (error) throw new Error(`Error al crear periodo: ${error.message}`);
    return data;
  }

  async createMonthlyPeriod(month: number, year: number): Promise<PayrollPeriod> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const paymentDate = new Date(year, month, 0);

    return this.createPeriod({
      period_number: month,
      period_year: year,
      period_type: 'ordinaria',
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      payment_date: paymentDate.toISOString().split('T')[0],
      status: 'open',
    });
  }

  async updatePeriodStatus(id: string, status: PayrollPeriod['status']): Promise<void> {
    const updates: Record<string, any> = { status, updated_at: new Date().toISOString() };

    if (status === 'calculated') updates.calculated_at = new Date().toISOString();
    if (status === 'stamped') updates.stamped_at = new Date().toISOString();
    if (status === 'closed') updates.closed_at = new Date().toISOString();

    const { error } = await supabase
      .from('payroll_periods')
      .update(updates)
      .eq('id', id);

    if (error) throw new Error(`Error al actualizar periodo: ${error.message}`);
  }

  async deletePeriod(id: string): Promise<void> {
    const { error } = await supabase
      .from('payroll_periods')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Error al eliminar periodo: ${error.message}`);
  }

  // Calculation Management
  async getCalculationsForPeriod(periodId: string): Promise<PayrollCalculation[]> {
    const { data, error } = await supabase
      .from('payroll_calculations')
      .select('*, employee:employees(id, employee_id, nombre, rfc, curp, nss, puesto, departamento, sueldo_bruto, salario_base_diario, sdi, banco, clabe_interbancaria)')
      .eq('period_id', periodId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Error al cargar cálculos: ${error.message}`);
    return data || [];
  }

  async runCalculationsForPeriod(periodId: string): Promise<PayrollCalculation[]> {
    const config = await payrollConfigService.getConfig();
    if (!config) throw new Error('La configuración de nómina no está establecida');

    const period = await this.getPeriodById(periodId);
    if (!period) throw new Error('Periodo no encontrado');

    // Calculate actual calendar days in the quincena
    const periodStart = new Date(period.start_date + 'T00:00:00');
    const periodEnd = new Date(period.end_date + 'T00:00:00');
    const calendarDays = Math.round((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Get active employees
    const { data: employees, error: empError } = await supabase
      .from('employees')
      .select('*')
      .eq('is_active', true);

    if (empError) throw new Error(`Error al cargar empleados: ${empError.message}`);
    if (!employees || employees.length === 0) throw new Error('No hay empleados activos');

    // Get incidences for the period
    const { data: incidences } = await supabase
      .from('payroll_incidences')
      .select('*')
      .eq('period_id', periodId)
      .eq('status', 'active');

    // Delete existing calculations for this period
    await supabase
      .from('payroll_calculations')
      .delete()
      .eq('period_id', periodId);

    const calculations: PayrollCalculation[] = [];

    for (const emp of employees) {
      const empIncidences = (incidences || []).filter(i => i.employee_id === emp.id);

      const absences = empIncidences
        .filter(i => i.tipo === 'falta' || i.tipo === 'permiso_sin_goce')
        .reduce((sum, i) => sum + i.dias, 0);

      const daysPaid = calendarDays;

      // jornada_factor: only apply reduction for "Reducida" schedules
      const horas = emp.horas_jornada || 8;
      const dias = emp.dias_jornada_semana || 6;
      const isReduced = emp.tipo_jornada === 'Reducida' || (horas < 8 && dias < 6);
      const jornadaFactor = isReduced ? (horas / 8) * (dias / 6) : 1;

      const result = payrollCalculationService.calculateFullPayroll({
        employee: emp as EmployeePayroll,
        days_worked: daysPaid - absences,
        days_paid: daysPaid,
        jornada_factor: jornadaFactor,
        incidences: empIncidences as PayrollIncidence[],
        config,
      });

      const calcData = {
        period_id: periodId,
        employee_id: emp.id,
        days_worked: daysPaid - absences,
        days_paid: daysPaid,
        salario_base_diario: emp.salario_base_diario || (emp.sueldo_bruto / 30),
        sdi: emp.sdi || payrollCalculationService.calculateSDI(emp.salario_base_diario || (emp.sueldo_bruto / 30), 1, config),
        sueldo: result.perceptions.sueldo,
        horas_extra_dobles: result.perceptions.horas_extra_dobles,
        horas_extra_triples: result.perceptions.horas_extra_triples,
        prima_dominical: result.perceptions.prima_dominical,
        vacaciones: result.perceptions.vacaciones,
        prima_vacacional: result.perceptions.prima_vacacional,
        aguinaldo: result.perceptions.aguinaldo,
        ptu: result.perceptions.ptu,
        bonos: result.perceptions.bonos,
        comisiones: result.perceptions.comisiones,
        otras_percepciones: result.perceptions.otras_percepciones,
        total_percepciones: result.perceptions.total,
        imss_empleado: result.deductions.imss_empleado,
        isr_retenido: result.deductions.isr_retenido,
        isr_antes_subsidio: result.deductions.isr_antes_subsidio,
        subsidio_empleo: result.deductions.subsidio_empleo,
        infonavit_empleado: result.deductions.infonavit_empleado,
        pension_alimenticia: result.deductions.pension_alimenticia,
        otras_deducciones: result.deductions.otras_deducciones,
        total_deducciones: result.deductions.total,
        imss_patron: result.employer_costs.imss_patron,
        infonavit_patron: result.employer_costs.infonavit_patron,
        rcv_patron: result.employer_costs.rcv_patron,
        impuesto_sobre_nomina: result.employer_costs.impuesto_sobre_nomina,
        total_costo_patron: result.employer_costs.total,
        total_neto: result.total_neto,
        imss_eym_patron: result.imss_breakdown.eym_patron,
        imss_eym_empleado: result.imss_breakdown.eym_empleado,
        imss_iv_patron: result.imss_breakdown.iv_patron,
        imss_iv_empleado: result.imss_breakdown.iv_empleado,
        imss_rt_patron: result.imss_breakdown.rt_patron,
        imss_rcv_patron: result.imss_breakdown.rcv_patron,
        imss_rcv_empleado: result.imss_breakdown.rcv_empleado,
        imss_guarderia_patron: result.imss_breakdown.guarderia_patron,
        status: 'calculated',
      };

      const { data: calc, error: calcError } = await supabase
        .from('payroll_calculations')
        .insert([calcData])
        .select()
        .single();

      if (calcError) throw new Error(`Error al guardar cálculo para ${emp.nombre}: ${calcError.message}`);
      calculations.push(calc);
    }

    // Update period totals
    const totals = {
      total_employees: calculations.length,
      total_gross: calculations.reduce((s, c) => s + c.total_percepciones, 0),
      total_deductions: calculations.reduce((s, c) => s + c.total_deducciones, 0),
      total_net: calculations.reduce((s, c) => s + c.total_neto, 0),
      total_employer_cost: calculations.reduce((s, c) => s + c.total_costo_patron, 0),
      status: 'calculated' as const,
      calculated_at: new Date().toISOString(),
    };

    await supabase
      .from('payroll_periods')
      .update(totals)
      .eq('id', periodId);

    return calculations;
  }

  // Incidence Management
  async getIncidencesForPeriod(periodId: string): Promise<PayrollIncidence[]> {
    const { data, error } = await supabase
      .from('payroll_incidences')
      .select('*, employee:employees(id, employee_id, nombre)')
      .eq('period_id', periodId)
      .eq('status', 'active')
      .order('fecha_inicio', { ascending: true });

    if (error) throw new Error(`Error al cargar incidencias: ${error.message}`);
    return data || [];
  }

  async getIncidencesForEmployee(employeeId: string): Promise<PayrollIncidence[]> {
    const { data, error } = await supabase
      .from('payroll_incidences')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('status', 'active')
      .order('fecha_inicio', { ascending: false });

    if (error) throw new Error(`Error al cargar incidencias: ${error.message}`);
    return data || [];
  }

  async createIncidence(incidence: Partial<PayrollIncidence>): Promise<PayrollIncidence> {
    const { data, error } = await supabase
      .from('payroll_incidences')
      .insert([incidence])
      .select()
      .single();

    if (error) throw new Error(`Error al crear incidencia: ${error.message}`);
    return data;
  }

  async updateIncidence(id: string, updates: Partial<PayrollIncidence>): Promise<PayrollIncidence> {
    const { data, error } = await supabase
      .from('payroll_incidences')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Error al actualizar incidencia: ${error.message}`);
    return data;
  }

  async deleteIncidence(id: string): Promise<void> {
    const { error } = await supabase
      .from('payroll_incidences')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(`Error al eliminar incidencia: ${error.message}`);
  }
}

export const payrollService = new PayrollService();
