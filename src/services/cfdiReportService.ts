import { supabase } from '../config/supabase';
import { TimePeriod } from '../components/dashboard/ExpensesByCategoryChart';

export interface CfdiRecord {
  id: string;
  facturama_cfdi_id: string;
  cfdi_uuid: string | null;
  cfdi_status: 'active' | 'cancelled';
  cfdi_date: string | null;
  invoice_ids: string[];
  invoice_numbers: string[];
  customer_id: string | null;
  customer_name: string | null;
  customer_rfc: string | null;
  customer_billing_name: string | null;
  customer_tax_regime: string | null;
  customer_cfdi_use: string | null;
  issuer_rfc: string | null;
  issuer_name: string | null;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_form: string | null;
  payment_method: string | null;
  currency: string;
  created_at: string;
}

export interface CfdiReportTotals {
  totalIssued: number;
  totalCancelled: number;
  totalSubtotal: number;
  totalDiscount: number;
  totalTax: number;
  totalAmount: number;
}

export interface CfdiReportData {
  records: CfdiRecord[];
  totals: CfdiReportTotals;
}

function getDateRangeForPeriod(period: TimePeriod, customStart?: Date | null, customEnd?: Date | null): { startDate: Date | null; endDate: Date | null } {
  const now = new Date();

  switch (period) {
    case 'last_7_days': {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'last_14_days': {
      const start = new Date(now);
      start.setDate(now.getDate() - 13);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'current_month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'prior_month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'last_3_months': {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'last_6_months': {
      const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'last_12_months': {
      const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'all_time':
      return { startDate: null, endDate: null };
    case 'custom':
      return { startDate: customStart ?? null, endDate: customEnd ?? null };
    default:
      return { startDate: null, endDate: null };
  }
}

class CfdiReportService {
  async getCfdiReport(
    period: TimePeriod,
    customStart?: Date | null,
    customEnd?: Date | null
  ): Promise<CfdiReportData> {
    const { startDate, endDate } = getDateRangeForPeriod(period, customStart, customEnd);

    let query = supabase
      .from('cfdis')
      .select('*')
      .order('cfdi_date', { ascending: false });

    if (startDate) {
      query = query.gte('cfdi_date', startDate.toISOString());
    }
    if (endDate) {
      query = query.lte('cfdi_date', endDate.toISOString());
    }

    const { data, error } = await query;

    if (error) throw error;

    const records: CfdiRecord[] = (data || []).map(row => ({
      ...row,
      subtotal: Number(row.subtotal),
      discount_amount: Number(row.discount_amount),
      tax_amount: Number(row.tax_amount),
      total_amount: Number(row.total_amount),
    }));

    const active = records.filter(r => r.cfdi_status === 'active');
    const cancelled = records.filter(r => r.cfdi_status === 'cancelled');

    const totals: CfdiReportTotals = {
      totalIssued: active.length,
      totalCancelled: cancelled.length,
      totalSubtotal: active.reduce((sum, r) => sum + r.subtotal, 0),
      totalDiscount: active.reduce((sum, r) => sum + r.discount_amount, 0),
      totalTax: active.reduce((sum, r) => sum + r.tax_amount, 0),
      totalAmount: active.reduce((sum, r) => sum + r.total_amount, 0),
    };

    return { records, totals };
  }
}

export const cfdiReportService = new CfdiReportService();
