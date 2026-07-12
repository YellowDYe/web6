// Quick test of the new pricing calculation logic
const { calculatePriceBreakdown, formatPriceBreakdown, validatePriceBreakdown } = require('./src/utils/priceCalculations.ts');

console.log('Testing NEW Pricing Logic\n');
console.log('='.repeat(50));

// Test case from documentation
const itemsSubtotal = 1000; // 10 dishes × $100
const planDiscountsTotal = 200; // 20% discount
const deliveryPrice = 100;
const customDiscountAmount = 50;
const taxRate = 16;

const breakdown = calculatePriceBreakdown(
  itemsSubtotal,
  planDiscountsTotal,
  deliveryPrice,
  customDiscountAmount,
  taxRate
);

console.log('\nTest Case: 10 dishes × $100 with 20% plan discount, $100 delivery, $50 custom discount\n');
console.log(formatPriceBreakdown(breakdown));

const validation = validatePriceBreakdown(breakdown);
console.log('\nValidation:', validation.valid ? 'PASSED ✓' : 'FAILED ✗');
if (!validation.valid) {
  console.log('Errors:', validation.errors);
}

console.log('\n' + '='.repeat(50));
console.log('Expected Final Total: $994');
console.log('Actual Final Total: $' + breakdown.finalTotal.toFixed(2));
console.log('Match:', breakdown.finalTotal === 994 ? 'YES ✓' : 'NO ✗');
