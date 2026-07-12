import * as XLSX from 'xlsx';
import { SatCfdi } from '../services/satDescargaService';

interface CfdiExcelOptions {
  year: number;
  month: number;
  emitidos: SatCfdi[];
  recibidos: SatCfdi[];
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function num(val: number | null | undefined): number {
  return val ? Number(val) : 0;
}

function buildEmitidosSheet(data: SatCfdi[]): XLSX.WorkSheet {
  const headers = [
    'Fecha', 'UUID', 'RFC Receptor', 'Nombre Receptor', 'Tipo',
    'Subtotal', 'IVA Trasladado', 'ISR Retenido', 'IVA Retenido', 'IEPS', 'Total', 'Metodo Pago', 'Moneda'
  ];

  const rows: (string | number)[][] = data.map(cfdi => [
    formatDate(cfdi.fecha_emision),
    cfdi.uuid_cfdi || '',
    cfdi.rfc_receptor || '',
    cfdi.nombre_receptor || '',
    cfdi.tipo_comprobante || '',
    num(cfdi.subtotal),
    num(cfdi.iva_trasladado),
    num(cfdi.isr_retenido),
    num(cfdi.iva_retenido),
    num(cfdi.ieps_trasladado),
    num(cfdi.total),
    cfdi.metodo_pago || '',
    cfdi.moneda || 'MXN',
  ]);

  const totalSubtotal = data.reduce((s, c) => s + num(c.subtotal), 0);
  const totalIva = data.reduce((s, c) => s + num(c.iva_trasladado), 0);
  const totalIsr = data.reduce((s, c) => s + num(c.isr_retenido), 0);
  const totalIvaRet = data.reduce((s, c) => s + num(c.iva_retenido), 0);
  const totalIeps = data.reduce((s, c) => s + num(c.ieps_trasladado), 0);
  const totalAmount = data.reduce((s, c) => s + num(c.total), 0);

  rows.push([]);
  rows.push(['', '', '', 'TOTALES', '', totalSubtotal, totalIva, totalIsr, totalIvaRet, totalIeps, totalAmount, '', '']);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 12 }, { wch: 38 }, { wch: 15 }, { wch: 35 }, { wch: 6 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 8 },
  ];
  return ws;
}

function buildRecibidosSheet(data: SatCfdi[]): XLSX.WorkSheet {
  const headers = [
    'Fecha', 'UUID', 'RFC Emisor', 'Nombre Emisor', 'Tipo',
    'Subtotal', 'IVA Trasladado', 'ISR Retenido', 'IVA Retenido', 'IEPS', 'Total', 'Metodo Pago', 'Moneda'
  ];

  const rows: (string | number)[][] = data.map(cfdi => [
    formatDate(cfdi.fecha_emision),
    cfdi.uuid_cfdi || '',
    cfdi.rfc_emisor || '',
    cfdi.nombre_emisor || '',
    cfdi.tipo_comprobante || '',
    num(cfdi.subtotal),
    num(cfdi.iva_trasladado),
    num(cfdi.isr_retenido),
    num(cfdi.iva_retenido),
    num(cfdi.ieps_trasladado),
    num(cfdi.total),
    cfdi.metodo_pago || '',
    cfdi.moneda || 'MXN',
  ]);

  const totalSubtotal = data.reduce((s, c) => s + num(c.subtotal), 0);
  const totalIva = data.reduce((s, c) => s + num(c.iva_trasladado), 0);
  const totalIsr = data.reduce((s, c) => s + num(c.isr_retenido), 0);
  const totalIvaRet = data.reduce((s, c) => s + num(c.iva_retenido), 0);
  const totalIeps = data.reduce((s, c) => s + num(c.ieps_trasladado), 0);
  const totalAmount = data.reduce((s, c) => s + num(c.total), 0);

  rows.push([]);
  rows.push(['', '', '', 'TOTALES', '', totalSubtotal, totalIva, totalIsr, totalIvaRet, totalIeps, totalAmount, '', '']);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 12 }, { wch: 38 }, { wch: 15 }, { wch: 35 }, { wch: 6 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 8 },
  ];
  return ws;
}

function buildSummarySheet(options: CfdiExcelOptions): XLSX.WorkSheet {
  const { emitidos, recibidos, year, month } = options;
  const monthName = new Date(year, month - 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });

  const totalIngresos = emitidos.reduce((s, c) => s + num(c.total), 0);
  const totalGastos = recibidos.reduce((s, c) => s + num(c.total), 0);

  const ivaEmitido = emitidos.reduce((s, c) => s + num(c.iva_trasladado), 0);
  const ivaRecibido = recibidos.reduce((s, c) => s + num(c.iva_trasladado), 0);
  const isrRetenidoEmitidos = emitidos.reduce((s, c) => s + num(c.isr_retenido), 0);
  const isrRetenidoRecibidos = recibidos.reduce((s, c) => s + num(c.isr_retenido), 0);
  const ivaRetenidoEmitidos = emitidos.reduce((s, c) => s + num(c.iva_retenido), 0);
  const ivaRetenidoRecibidos = recibidos.reduce((s, c) => s + num(c.iva_retenido), 0);

  const rows: (string | number)[][] = [
    ['Reporte CFDI SAT'],
    [],
    ['Periodo', monthName],
    [],
    ['Resumen General'],
    ['Total Ingresos (Emitidos)', totalIngresos],
    ['Total Gastos (Recibidos)', totalGastos],
    ['Balance', totalIngresos - totalGastos],
    [],
    ['Cantidad de CFDI'],
    ['CFDI Emitidos', emitidos.length],
    ['CFDI Recibidos', recibidos.length],
    [],
    ['Desglose Fiscal - Emitidos (Ingresos)'],
    ['IVA Trasladado (Cobrado)', ivaEmitido],
    ['ISR Retenido por Clientes', isrRetenidoEmitidos],
    ['IVA Retenido por Clientes', ivaRetenidoEmitidos],
    [],
    ['Desglose Fiscal - Recibidos (Gastos)'],
    ['IVA Acreditable (Pagado)', ivaRecibido],
    ['ISR Retenido a Proveedores', isrRetenidoRecibidos],
    ['IVA Retenido a Proveedores', ivaRetenidoRecibidos],
    [],
    ['Resumen IVA'],
    ['IVA Cobrado (Emitidos)', ivaEmitido],
    ['IVA Pagado (Recibidos)', ivaRecibido],
    ['IVA por Pagar / a Favor', ivaEmitido - ivaRecibido],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 32 }, { wch: 18 }];
  return ws;
}

export function generateCfdiExcel(options: CfdiExcelOptions): void {
  const wb = XLSX.utils.book_new();

  const summarySheet = buildSummarySheet(options);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumen');

  if (options.emitidos.length > 0) {
    const emitidosSheet = buildEmitidosSheet(options.emitidos);
    XLSX.utils.book_append_sheet(wb, emitidosSheet, 'Emitidos (Ingresos)');
  }

  if (options.recibidos.length > 0) {
    const recibidosSheet = buildRecibidosSheet(options.recibidos);
    XLSX.utils.book_append_sheet(wb, recibidosSheet, 'Recibidos (Gastos)');
  }

  const monthStr = String(options.month).padStart(2, '0');
  const filename = `CFDI_SAT_${options.year}_${monthStr}.xlsx`;
  XLSX.writeFile(wb, filename);
}
