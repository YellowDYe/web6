// Diagnostic script to check February 2026 invoice data
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

// Read .env file manually
const envContent = readFileSync('.env', 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const supabaseKey = envVars.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnoseTaxData() {
  console.log('=== Diagnosing February 2026 Tax Data ===\n');

  // Check invoices for February 2026
  const { data: invoices, error: invoicesError } = await supabase
    .from('invoices')
    .select('id, payment_date, tax_amount, delivery_tax_amount, invoice_status')
    .gte('payment_date', '2026-02-01')
    .lt('payment_date', '2026-03-01')
    .order('payment_date');

  if (invoicesError) {
    console.error('Error fetching invoices:', invoicesError);
    return;
  }

  console.log(`Found ${invoices.length} invoices with payment_date in February 2026:`);

  let totalIVAPaid = 0;
  let totalIVAUnpaid = 0;

  invoices.forEach(invoice => {
    const iva = (invoice.tax_amount || 0) + (invoice.delivery_tax_amount || 0);
    console.log(`  - ID ${invoice.id}: ${invoice.payment_date}, IVA: ${iva.toFixed(2)}, Status: ${invoice.invoice_status}`);

    if (invoice.invoice_status === 'paid') {
      totalIVAPaid += iva;
    } else {
      totalIVAUnpaid += iva;
    }
  });

  console.log(`\nTotal IVA Cobrado (paid invoices): ${totalIVAPaid.toFixed(2)}`);
  console.log(`Total IVA Unpaid: ${totalIVAUnpaid.toFixed(2)}`);

  // Check what getMonthlyTaxData would fetch
  console.log('\n=== Checking getMonthlyTaxData query ===');

  const now = new Date('2026-02-16T12:00:00');
  const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const startDateStr = twelveMonthsAgo.toISOString().split('T')[0];
  const endDateStr = nextMonth.toISOString().split('T')[0];

  console.log(`Date range: ${startDateStr} to ${endDateStr} (exclusive)`);

  const { data: rangeInvoices, error: rangeError } = await supabase
    .from('invoices')
    .select('payment_date, tax_amount, delivery_tax_amount')
    .gte('payment_date', startDateStr)
    .lt('payment_date', endDateStr)
    .eq('invoice_status', 'paid')
    .not('payment_date', 'is', null)
    .order('payment_date', { ascending: true });

  if (rangeError) {
    console.error('Error fetching range invoices:', rangeError);
    return;
  }

  console.log(`\nTotal invoices fetched by getMonthlyTaxData: ${rangeInvoices.length}`);

  const feb2026Invoices = rangeInvoices.filter(inv => {
    const dateStr = String(inv.payment_date);
    return dateStr.startsWith('2026-02');
  });

  console.log(`Invoices in February 2026: ${feb2026Invoices.length}`);

  let feb2026IVA = 0;
  feb2026Invoices.forEach(invoice => {
    const iva = (invoice.tax_amount || 0) + (invoice.delivery_tax_amount || 0);
    feb2026IVA += iva;
    console.log(`  - ${invoice.payment_date}: IVA ${iva.toFixed(2)}`);
  });

  console.log(`\nTotal IVA for February 2026 from getMonthlyTaxData query: ${feb2026IVA.toFixed(2)}`);

  // Check what getTaxTotalsByDateRange would fetch for current month
  console.log('\n=== Checking getTaxTotalsByDateRange for current month ===');

  const currentMonthStart = new Date(2026, 1, 1); // Feb 1, 2026
  const currentMonthEnd = new Date(2026, 2, 0); // Last day of Feb 2026

  const currentStartStr = currentMonthStart.toISOString().split('T')[0];
  const currentNextDay = new Date(currentMonthEnd);
  currentNextDay.setDate(currentNextDay.getDate() + 1);
  const currentEndStr = currentNextDay.toISOString().split('T')[0];

  console.log(`Current month range: ${currentStartStr} to ${currentEndStr} (exclusive)`);

  const { data: currentInvoices, error: currentError } = await supabase
    .from('invoices')
    .select('tax_amount, delivery_tax_amount')
    .gte('payment_date', currentStartStr)
    .lt('payment_date', currentEndStr)
    .eq('invoice_status', 'paid')
    .not('payment_date', 'is', null);

  if (currentError) {
    console.error('Error fetching current month invoices:', currentError);
    return;
  }

  const currentMonthIVA = currentInvoices.reduce((sum, inv) =>
    sum + (inv.tax_amount || 0) + (inv.delivery_tax_amount || 0), 0
  );

  console.log(`Total IVA from getTaxTotalsByDateRange (current month): ${currentMonthIVA.toFixed(2)}`);
  console.log(`Number of invoices: ${currentInvoices.length}`);
}

diagnoseTaxData().catch(console.error);
