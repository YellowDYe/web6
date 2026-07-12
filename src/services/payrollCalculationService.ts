import {
  PayrollConfig,
  PayrollCalculationInput,
  PayrollCalculationResult,
  ISRTableRow,
  SubsidioTableRow,
  IMSSRates,
} from '../types/payroll';

// ISR Monthly Table 2026 (Art. 96 LISR)
const ISR_TABLE_MONTHLY: ISRTableRow[] = [
  { limite_inferior: 0.01, limite_superior: 746.04, cuota_fija: 0, tasa_excedente: 1.92 },
  { limite_inferior: 746.05, limite_superior: 6332.05, cuota_fija: 14.32, tasa_excedente: 6.40 },
  { limite_inferior: 6332.06, limite_superior: 11128.01, cuota_fija: 371.83, tasa_excedente: 10.88 },
  { limite_inferior: 11128.02, limite_superior: 12935.82, cuota_fija: 893.63, tasa_excedente: 16.00 },
  { limite_inferior: 12935.83, limite_superior: 15487.71, cuota_fija: 1182.88, tasa_excedente: 17.92 },
  { limite_inferior: 15487.72, limite_superior: 31236.49, cuota_fija: 1640.18, tasa_excedente: 21.36 },
  { limite_inferior: 31236.50, limite_superior: 49233.00, cuota_fija: 5004.12, tasa_excedente: 23.52 },
  { limite_inferior: 49233.01, limite_superior: 93993.90, cuota_fija: 9236.89, tasa_excedente: 30.00 },
  { limite_inferior: 93993.91, limite_superior: 125325.20, cuota_fija: 22665.17, tasa_excedente: 32.00 },
  { limite_inferior: 125325.21, limite_superior: 375975.61, cuota_fija: 32691.18, tasa_excedente: 34.00 },
  { limite_inferior: 375975.62, limite_superior: 999999999, cuota_fija: 117912.32, tasa_excedente: 35.00 },
];

// Quincenal ISR table (monthly / 2)
const ISR_TABLE_QUINCENAL: ISRTableRow[] = ISR_TABLE_MONTHLY.map(row => ({
  limite_inferior: parseFloat((row.limite_inferior / 2).toFixed(2)),
  limite_superior: row.limite_superior === 999999999 ? 999999999 : parseFloat((row.limite_superior / 2).toFixed(2)),
  cuota_fija: parseFloat((row.cuota_fija / 2).toFixed(2)),
  tasa_excedente: row.tasa_excedente,
}));

// Subsidio al empleo table (monthly)
const SUBSIDIO_TABLE_MONTHLY: SubsidioTableRow[] = [
  { desde: 0.01, hasta: 1768.96, subsidio: 407.02 },
  { desde: 1768.97, hasta: 2653.38, subsidio: 406.83 },
  { desde: 2653.39, hasta: 3472.84, subsidio: 406.62 },
  { desde: 3472.85, hasta: 3537.87, subsidio: 392.77 },
  { desde: 3537.88, hasta: 4446.15, subsidio: 382.46 },
  { desde: 4446.16, hasta: 4717.18, subsidio: 354.23 },
  { desde: 4717.19, hasta: 5335.42, subsidio: 324.87 },
  { desde: 5335.43, hasta: 6224.67, subsidio: 294.63 },
  { desde: 6224.68, hasta: 7113.90, subsidio: 253.54 },
  { desde: 7113.91, hasta: 7382.33, subsidio: 217.61 },
  { desde: 7382.34, hasta: 999999999, subsidio: 0 },
];

// Quincenal subsidio table (monthly / 2)
const SUBSIDIO_TABLE_QUINCENAL: SubsidioTableRow[] = SUBSIDIO_TABLE_MONTHLY.map(row => ({
  desde: parseFloat((row.desde / 2).toFixed(2)),
  hasta: row.hasta === 999999999 ? 999999999 : parseFloat((row.hasta / 2).toFixed(2)),
  subsidio: parseFloat((row.subsidio / 2).toFixed(2)),
}));

// IMSS 2026 rates
function getIMSSRates(primaRiesgo: number, ceavPatron: number): IMSSRates {
  return {
    eym_cuota_fija_patron: 20.40,
    eym_excedente_patron: 1.10,
    eym_excedente_empleado: 0.40,
    eym_prestaciones_patron: 0.70,
    eym_prestaciones_empleado: 0.25,
    eym_gastos_medicos_patron: 1.05,
    eym_gastos_medicos_empleado: 0.375,
    iv_patron: 1.75,
    iv_empleado: 0.625,
    rt_patron: primaRiesgo,
    guarderia_patron: 1.00,
    retiro_patron: 2.00,
    ceav_patron: ceavPatron,
    ceav_empleado: 1.125,
    infonavit_patron: 5.00,
  };
}

class PayrollCalculationService {
  calculateISR(baseGravable: number, periodicidad: 'quincenal' | 'mensual' = 'quincenal'): { isrAntesSubsidio: number; subsidio: number; isrRetenido: number } {
    if (baseGravable <= 0) {
      return { isrAntesSubsidio: 0, subsidio: 0, isrRetenido: 0 };
    }

    const isrTable = periodicidad === 'quincenal' ? ISR_TABLE_QUINCENAL : ISR_TABLE_MONTHLY;
    const subsidioTable = periodicidad === 'quincenal' ? SUBSIDIO_TABLE_QUINCENAL : SUBSIDIO_TABLE_MONTHLY;

    const row = isrTable.find(
      r => baseGravable >= r.limite_inferior && baseGravable <= r.limite_superior
    );

    if (!row) {
      return { isrAntesSubsidio: 0, subsidio: 0, isrRetenido: 0 };
    }

    const excedente = baseGravable - row.limite_inferior;
    const isrMarginal = excedente * (row.tasa_excedente / 100);
    const isrAntesSubsidio = parseFloat((row.cuota_fija + isrMarginal).toFixed(2));

    const subsidioRow = subsidioTable.find(
      s => baseGravable >= s.desde && baseGravable <= s.hasta
    );
    const subsidio = subsidioRow?.subsidio || 0;

    const isrRetenido = Math.max(0, parseFloat((isrAntesSubsidio - subsidio).toFixed(2)));

    return { isrAntesSubsidio, subsidio, isrRetenido };
  }

  calculateIMSSEmployee(sdi: number, daysPaid: number, config: PayrollConfig): {
    total: number;
    eym: number;
    iv: number;
    rcv: number;
  } {
    const rates = getIMSSRates(config.prima_riesgo, config.ceav_patron_porcentaje || 3.150);
    const uma = config.uma_diario;
    const topeSdi = uma * 25;
    const sdiCapped = Math.min(sdi, topeSdi);

    // EyM excedente (employee only pays on excess over 3 UMA)
    const excedenteBase = Math.max(0, sdiCapped - (3 * uma));
    const eymExcedente = excedenteBase * daysPaid * (rates.eym_excedente_empleado / 100);
    const eymPrestaciones = sdiCapped * daysPaid * (rates.eym_prestaciones_empleado / 100);
    const eymGastosMedicos = sdiCapped * daysPaid * (rates.eym_gastos_medicos_empleado / 100);
    const eym = eymExcedente + eymPrestaciones + eymGastosMedicos;

    // IV
    const iv = sdiCapped * daysPaid * (rates.iv_empleado / 100);

    // CEAV (employee portion)
    const rcv = sdiCapped * daysPaid * (rates.ceav_empleado / 100);

    const total = parseFloat((eym + iv + rcv).toFixed(2));

    return {
      total,
      eym: parseFloat(eym.toFixed(2)),
      iv: parseFloat(iv.toFixed(2)),
      rcv: parseFloat(rcv.toFixed(2)),
    };
  }

  calculateIMSSEmployer(sdi: number, daysPaid: number, config: PayrollConfig): {
    total: number;
    eym: number;
    iv: number;
    rt: number;
    rcv: number;
    guarderia: number;
  } {
    const rates = getIMSSRates(config.prima_riesgo, config.ceav_patron_porcentaje || 3.150);
    const uma = config.uma_diario;
    const topeSdi = uma * 25;
    const sdiCapped = Math.min(sdi, topeSdi);

    // EyM cuota fija: base is UMA (post-2016 reform, LSS Art. 106)
    const cuotaFija = uma * daysPaid * (rates.eym_cuota_fija_patron / 100);
    const excedenteBase = Math.max(0, sdiCapped - (3 * uma));
    const eymExcedente = excedenteBase * daysPaid * (rates.eym_excedente_patron / 100);
    const eymPrestaciones = sdiCapped * daysPaid * (rates.eym_prestaciones_patron / 100);
    const eymGastosMedicos = sdiCapped * daysPaid * (rates.eym_gastos_medicos_patron / 100);
    const eym = cuotaFija + eymExcedente + eymPrestaciones + eymGastosMedicos;

    // IV
    const iv = sdiCapped * daysPaid * (rates.iv_patron / 100);

    // RT
    const rt = sdiCapped * daysPaid * (rates.rt_patron / 100);

    // RCV (retiro + CEAV)
    const retiro = sdiCapped * daysPaid * (rates.retiro_patron / 100);
    const ceav = sdiCapped * daysPaid * (rates.ceav_patron / 100);
    const rcv = retiro + ceav;

    // Guarderias
    const guarderia = sdiCapped * daysPaid * (rates.guarderia_patron / 100);

    const total = parseFloat((eym + iv + rt + rcv + guarderia).toFixed(2));

    return {
      total,
      eym: parseFloat(eym.toFixed(2)),
      iv: parseFloat(iv.toFixed(2)),
      rt: parseFloat(rt.toFixed(2)),
      rcv: parseFloat(rcv.toFixed(2)),
      guarderia: parseFloat(guarderia.toFixed(2)),
    };
  }

  calculateSDI(salarioBaseDiario: number, aniosAntiguedad: number, config: PayrollConfig): number {
    const diasVacaciones = this.getDiasVacaciones(aniosAntiguedad, config.dias_vacaciones_primer_anio);
    const primaVacacional = config.prima_vacacional_porcentaje / 100;
    const diasAguinaldo = config.dias_aguinaldo;

    const factor = 1 + (diasAguinaldo / 365) + ((diasVacaciones * primaVacacional) / 365);
    return parseFloat((salarioBaseDiario * factor).toFixed(2));
  }

  private getDiasVacaciones(anios: number, baseVacaciones: number): number {
    if (anios <= 0) return baseVacaciones;
    if (anios <= 1) return baseVacaciones;
    if (anios <= 2) return baseVacaciones + 2;
    if (anios <= 3) return baseVacaciones + 4;
    if (anios <= 4) return baseVacaciones + 6;
    if (anios <= 5) return baseVacaciones + 8;
    // After 5 years: +2 every 5 years
    const extra = Math.floor((anios - 1) / 5) * 2;
    return baseVacaciones + 8 + extra;
  }

  calculateFullPayroll(input: PayrollCalculationInput): PayrollCalculationResult {
    const { employee, days_paid, jornada_factor, incidences, config } = input;
    const sbd = employee.salario_base_diario || (employee.sueldo_bruto / 30);
    const sdi = employee.sdi || this.calculateSDI(sbd, 1, config);
    const horasJornada = employee.horas_jornada || 8;

    // Base salary for the quincena: daily salary * days paid
    // jornada_factor only applies for "Reducida" schedules (< 1.0)
    const factor = jornada_factor < 1 ? jornada_factor : 1;
    const sueldo = parseFloat((sbd * days_paid * factor).toFixed(2));

    // Process incidences
    let horasExtraDobles = 0;
    let horasExtraTriples = 0;
    let primaDominical = 0;
    let vacaciones = 0;
    let primaVacacional = 0;
    let diasFalta = 0;

    for (const inc of incidences) {
      switch (inc.tipo) {
        case 'horas_extra': {
          const horas = inc.horas || 0;
          if (horas <= 9) {
            horasExtraDobles += sbd / horasJornada * 2 * horas;
          } else {
            horasExtraDobles += sbd / horasJornada * 2 * 9;
            horasExtraTriples += sbd / horasJornada * 3 * (horas - 9);
          }
          break;
        }
        case 'prima_dominical':
          primaDominical += sbd * 0.25 * inc.dias;
          break;
        case 'vacaciones':
          vacaciones += sbd * inc.dias;
          primaVacacional += sbd * inc.dias * (config.prima_vacacional_porcentaje / 100);
          break;
        case 'falta':
        case 'permiso_sin_goce':
          diasFalta += inc.dias;
          break;
      }
    }

    // Deduct absences from salary
    const deduccionFaltas = sbd * diasFalta * factor;
    const sueldoAjustado = Math.max(0, sueldo - deduccionFaltas);

    const totalPercepciones = parseFloat((
      sueldoAjustado + horasExtraDobles + horasExtraTriples +
      primaDominical + vacaciones + primaVacacional
    ).toFixed(2));

    // IMSS days: for "semana reducida" employees, prorate by dias_jornada_semana / 7 (RACERF Art. 116)
    const diasJornada = employee.dias_jornada_semana || 6;
    const isReducedSchedule = employee.tipo_jornada === 'Reducida' || diasJornada < 6;
    const effectiveDays = days_paid - diasFalta;
    const diasCotizados = isReducedSchedule
      ? Math.round(effectiveDays * (diasJornada / 7))
      : effectiveDays;

    // IMSS Employee (SDI unchanged, days prorated for reduced schedules)
    const imssEmpleado = this.calculateIMSSEmployee(sdi, diasCotizados, config);

    // ISR quincenal
    const baseGravableISR = totalPercepciones - imssEmpleado.total;
    const isr = this.calculateISR(baseGravableISR, 'quincenal');

    const totalDeducciones = parseFloat((imssEmpleado.total + isr.isrRetenido).toFixed(2));

    // IMSS Employer costs (informational, not deducted from employee)
    const imssPatron = this.calculateIMSSEmployer(sdi, diasCotizados, config);
    const infonavitPatron = parseFloat((sdi * diasCotizados * (config.infonavit_porcentaje / 100)).toFixed(2));
    const isnRate = config.isn_porcentaje || 3.0;
    const impuestoSobreNomina = parseFloat((totalPercepciones * (isnRate / 100)).toFixed(2));
    const totalCostoPatron = parseFloat((imssPatron.total + infonavitPatron + impuestoSobreNomina).toFixed(2));

    const totalNeto = parseFloat((totalPercepciones - totalDeducciones).toFixed(2));

    return {
      perceptions: {
        sueldo: sueldoAjustado,
        horas_extra_dobles: parseFloat(horasExtraDobles.toFixed(2)),
        horas_extra_triples: parseFloat(horasExtraTriples.toFixed(2)),
        prima_dominical: parseFloat(primaDominical.toFixed(2)),
        vacaciones: parseFloat(vacaciones.toFixed(2)),
        prima_vacacional: parseFloat(primaVacacional.toFixed(2)),
        aguinaldo: 0,
        ptu: 0,
        bonos: 0,
        comisiones: 0,
        otras_percepciones: 0,
        total: totalPercepciones,
      },
      deductions: {
        imss_empleado: imssEmpleado.total,
        isr_retenido: isr.isrRetenido,
        isr_antes_subsidio: isr.isrAntesSubsidio,
        subsidio_empleo: isr.subsidio,
        infonavit_empleado: 0,
        pension_alimenticia: 0,
        otras_deducciones: 0,
        total: totalDeducciones,
      },
      employer_costs: {
        imss_patron: imssPatron.total,
        infonavit_patron: infonavitPatron,
        rcv_patron: imssPatron.rcv,
        impuesto_sobre_nomina: impuestoSobreNomina,
        total: totalCostoPatron,
      },
      imss_breakdown: {
        eym_patron: imssPatron.eym,
        eym_empleado: imssEmpleado.eym,
        iv_patron: imssPatron.iv,
        iv_empleado: imssEmpleado.iv,
        rt_patron: imssPatron.rt,
        rcv_patron: imssPatron.rcv,
        rcv_empleado: imssEmpleado.rcv,
        guarderia_patron: imssPatron.guarderia,
      },
      total_neto: totalNeto,
    };
  }
}

export const payrollCalculationService = new PayrollCalculationService();
