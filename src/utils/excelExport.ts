import * as XLSX from 'xlsx';

export interface IncomeReportRow {
  date: string;
  description: string;
  amount: number;
  iva: number;
  sourceType: 'invoice' | 'income';
  bankAccountName: string;
}

export interface ExpenseReportRow {
  date: string;
  name: string;
  conceptName: string;
  supplierName: string;
  subtotal: number;
  iva: number;
  isr: number;
  total: number;
  invoiceNumber: string;
  bankAccountName: string;
}

interface ExcelReportOptions {
  startDate: string;
  endDate: string;
  bankAccountName: string;
  incomeData?: IncomeReportRow[];
  expenseData?: ExpenseReportRow[];
}

function formatDateForExcel(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function buildIncomeSheet(data: IncomeReportRow[]): XLSX.WorkSheet {
  const headers = ['Fecha', 'Descripcion', 'Monto', 'IVA', 'Fuente', 'Cuenta Bancaria'];
  const rows: (string | number)[][] = data.map(row => [
    formatDateForExcel(row.date),
    row.description,
    row.amount,
    row.iva,
    row.sourceType === 'invoice' ? 'Factura' : 'Ingreso Manual',
    row.bankAccountName,
  ]);

  const totalIncome = data.reduce((sum, r) => sum + r.amount, 0);
  const totalIva = data.reduce((sum, r) => sum + r.iva, 0);
  rows.push([]);
  rows.push(['', 'TOTAL INGRESOS', totalIncome, totalIva, '', '']);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 40 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
  ];
  return ws;
}

function buildExpenseSheet(data: ExpenseReportRow[]): XLSX.WorkSheet {
  const headers = ['Fecha', 'Nombre', 'Concepto', 'Proveedor', 'Subtotal', 'IVA', 'ISR', 'Total', 'No. Factura', 'Cuenta Bancaria'];
  const rows: (string | number)[][] = data.map(row => [
    formatDateForExcel(row.date),
    row.name,
    row.conceptName,
    row.supplierName,
    row.subtotal,
    row.iva,
    row.isr,
    row.total,
    row.invoiceNumber,
    row.bankAccountName,
  ]);

  const totalSubtotal = data.reduce((sum, r) => sum + r.subtotal, 0);
  const totalIva = data.reduce((sum, r) => sum + r.iva, 0);
  const totalIsr = data.reduce((sum, r) => sum + r.isr, 0);
  const totalExpenses = data.reduce((sum, r) => sum + r.total, 0);
  rows.push([]);
  rows.push(['', 'TOTAL GASTOS', '', '', totalSubtotal, totalIva, totalIsr, totalExpenses, '', '']);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 35 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
    { wch: 22 },
  ];
  return ws;
}

function buildSummarySheet(options: ExcelReportOptions): XLSX.WorkSheet {
  const totalIncome = options.incomeData?.reduce((sum, r) => sum + r.amount, 0) ?? 0;
  const totalExpenses = options.expenseData?.reduce((sum, r) => sum + r.total, 0) ?? 0;
  const netBalance = totalIncome - totalExpenses;

  const ivaCobrado = options.incomeData?.reduce((sum, r) => sum + r.iva, 0) ?? 0;
  const ivaPagado = options.expenseData?.reduce((sum, r) => sum + r.iva, 0) ?? 0;
  const ivaNeto = ivaCobrado - ivaPagado;
  const isrRetenido = options.expenseData?.reduce((sum, r) => sum + r.isr, 0) ?? 0;

  const rows: (string | number)[][] = [
    ['Reporte Financiero'],
    [],
    ['Periodo', `${options.startDate} - ${options.endDate}`],
    ['Cuenta Bancaria', options.bankAccountName],
    [],
    ['Resumen Financiero'],
    ['Total Ingresos', totalIncome],
    ['Total Gastos', totalExpenses],
    ['Balance Neto', netBalance],
    [],
    ['Resumen Fiscal'],
    ['IVA Cobrado (Ingresos)', ivaCobrado],
    ['IVA Pagado (Gastos)', ivaPagado],
    ['IVA Neto (Cobrado - Pagado)', ivaNeto],
    ['ISR Retenido (Gastos)', isrRetenido],
    [],
    ['Detalles'],
    ['Numero de ingresos', options.incomeData?.length ?? 0],
    ['Numero de gastos', options.expenseData?.length ?? 0],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 30 }];
  return ws;
}

export function generateFinancialExcel(options: ExcelReportOptions): void {
  const wb = XLSX.utils.book_new();

  const summarySheet = buildSummarySheet(options);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumen');

  if (options.incomeData && options.incomeData.length > 0) {
    const incomeSheet = buildIncomeSheet(options.incomeData);
    XLSX.utils.book_append_sheet(wb, incomeSheet, 'Ingresos');
  }

  if (options.expenseData && options.expenseData.length > 0) {
    const expenseSheet = buildExpenseSheet(options.expenseData);
    XLSX.utils.book_append_sheet(wb, expenseSheet, 'Gastos');
  }

  const startClean = options.startDate.replace(/\//g, '-');
  const endClean = options.endDate.replace(/\//g, '-');
  const filename = `Reporte_Financiero_${startClean}_${endClean}.xlsx`;

  XLSX.writeFile(wb, filename);
}
