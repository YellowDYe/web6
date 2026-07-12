# Price Calculation Example

## Scenario
A customer orders:
- 10 dishes from the "Balance" meal plan at $100 each
- Has a 20% plan discount for ordering 10+ dishes
- Adds delivery for $100
- Receives a custom $50 discount

## Step-by-Step Calculation

### Step 1: Calculate Items Subtotal
```
10 dishes × $100/dish = $1,000.00
```

### Step 2: Apply Plan-Specific Discount
```
Plan discount (20%): $1,000 × 0.20 = $200.00
Subtotal after plan discount: $1,000 - $200 = $800.00
```

### Step 3: Add Delivery
```
Delivery cost: $100.00
Subtotal before tax: $800 + $100 = $900.00
```

### Step 4: Calculate Tax
```
Tax (IVA 16%): $900 × 0.16 = $144.00
```

### Step 5: Calculate Total Before Custom Discount
```
Total before custom discount: $900 + $144 = $1,044.00
```

### Step 6: Apply Custom Discount
```
Custom discount: $50.00
Final Total: $1,044 - $50 = $994.00
```

## Summary Table

| Description | Amount |
|------------|--------|
| Items Subtotal | $1,000.00 |
| - Plan Discount (20%) | -$200.00 |
| = Subtotal After Discounts | $800.00 |
| + Delivery | +$100.00 |
| = **Subtotal Before Tax** | **$900.00** |
| + Tax (16%) | +$144.00 |
| = Total Before Custom Discount | $1,044.00 |
| - Custom Discount | -$50.00 |
| = **FINAL TOTAL** | **$994.00** |

## How This Appears in OrderSummary

```
Subtotal (comidas): $1,000.00
Descuento Balance 10 platillos (20%): -$200.00
Envío: $100.00
─────────────────────────────────────
Subtotal antes de impuestos: $900.00
IVA (16%): $144.00
─────────────────────────────────────
Total antes de descuento: $1,044.00
Descuento personalizado: -$50.00
═════════════════════════════════════
Total del Pedido: $994.00
```

## Invoice Storage

In the `invoices` table:
- `subtotal`: 900.00 (subtotal before tax)
- `delivery_option_price`: 100.00
- `tax_amount`: 144.00
- `custom_discount_amount`: 50.00
- `total_amount`: 994.00 (final total)

## PayPal Invoice

PayPal receives:
- Line items with base prices (before tax)
- Delivery as shipping with tax applied
- Custom discount as invoice discount
- Tax rate of 16% applied to items and shipping
- Final total should match: $994.00

## Key Points

1. **Plan discounts** reduce the taxable base
2. **Tax** is calculated on the reduced base + delivery
3. **Custom discounts** are final adjustments (not taxable)
4. This ensures compliance with tax regulations where:
   - Marketing discounts reduce taxable amount
   - Post-sale adjustments don't affect tax calculation
