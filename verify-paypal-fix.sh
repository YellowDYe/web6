#!/bin/bash

echo "=========================================="
echo "PayPal Integration Fix Verification"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1 exists"
        return 0
    else
        echo -e "${RED}✗${NC} $1 missing"
        return 1
    fi
}

check_directory() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1 directory exists"
        return 0
    else
        echo -e "${RED}✗${NC} $1 directory missing"
        return 1
    fi
}

check_content() {
    if grep -q "$2" "$1" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} $3"
        return 0
    else
        echo -e "${RED}✗${NC} $3"
        return 1
    fi
}

echo "1. Checking Webhook Files..."
echo "----------------------------"
check_directory "supabase/functions/paypal-webhook"
check_file "supabase/functions/paypal-webhook/index.ts"
check_content "supabase/functions/paypal-webhook/index.ts" "INVOICING.INVOICE.PAID" "Webhook handles INVOICE.PAID event"
check_content "supabase/functions/paypal-webhook/index.ts" "handleInvoicePaid" "Webhook has payment handler"
echo ""

echo "2. Checking Database Migration..."
echo "----------------------------------"
MIGRATION_FILE=$(ls supabase/migrations/*_add_paypal_webhook_logs.sql 2>/dev/null | head -1)
if [ -n "$MIGRATION_FILE" ]; then
    echo -e "${GREEN}✓${NC} Webhook logs migration exists"
    check_content "$MIGRATION_FILE" "paypal_webhook_logs" "Migration creates webhook logs table"
else
    echo -e "${RED}✗${NC} Webhook logs migration missing"
fi
echo ""

echo "3. Checking PayPal Service Updates..."
echo "--------------------------------------"
check_file "src/services/paypalService.ts"
check_content "src/services/paypalService.ts" "Prefer: return=representation" "Service requests full response representation"
check_content "src/services/paypalService.ts" "201 Created" "Service handles 201 Created responses"
check_content "src/services/paypalService.ts" "Location" "Service checks Location header"
echo ""

echo "4. Checking Invoice Service Updates..."
echo "---------------------------------------"
check_file "src/services/invoiceService.ts"
check_content "src/services/invoiceService.ts" "validatePayPalInvoiceResponse" "Validation method exists"
echo ""

echo "5. Checking UI Updates..."
echo "-------------------------"
check_file "src/components/admin/PayPalSettings.tsx"
check_content "src/components/admin/PayPalSettings.tsx" "Webhook" "PayPal settings shows webhook section"
check_content "src/components/admin/PayPalSettings.tsx" "paypal-webhook" "Webhook URL displayed"
echo ""

echo "6. Checking Documentation..."
echo "----------------------------"
check_file "QUICK_START.md"
check_file "PAYPAL_WEBHOOK_DEPLOYMENT.md"
check_file "PAYPAL_FIX_SUMMARY.md"
echo ""

echo "=========================================="
echo "Verification Complete!"
echo "=========================================="
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo "1. Deploy webhook: supabase functions deploy paypal-webhook"
echo "2. Run migration: supabase db push"
echo "3. Configure webhook in PayPal Dashboard"
echo "4. Test invoice creation"
echo ""
echo "See QUICK_START.md for detailed instructions"
