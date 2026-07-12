  private validatePayPalInvoiceResponse(response: any): {
    isValid: boolean;
    missingFields: string[];
    responseKeys: string[];
  } {
    const result = {
      isValid: true,
      missingFields: [] as string[],
      responseKeys: [] as string[]
    };

    if (!response) {
      console.error('[PayPal Validation] Response is null or undefined');
      result.isValid = false;
      result.missingFields.push('entire_response');
      return result;
    }

    result.responseKeys = Object.keys(response);

    console.log('[PayPal Validation] ===== VALIDATING PAYPAL RESPONSE =====');
    console.log('[PayPal Validation] Response structure:', JSON.stringify({
      hasId: !!response.id,
      hasStatus: !!response.status,
      hasDetail: !!response.detail,
      hasInvoicer: !!response.invoicer,
      hasPrimaryRecipients: !!response.primary_recipients,
      hasItems: !!response.items,
      hasAmount: !!response.amount,
      hasLinks: !!response.links,
      detailKeys: response.detail ? Object.keys(response.detail) : [],
      amountKeys: response.amount ? Object.keys(response.amount) : [],
      topLevelKeys: result.responseKeys
    }, null, 2));

    // Only validate critical fields (id and status)
    if (!response.id) {
      console.error('[PayPal Validation] CRITICAL: Missing required field: id');
      result.missingFields.push('id');
      result.isValid = false;
    } else {
      console.log('[PayPal Validation] ✓ Invoice ID present:', response.id);
    }

    if (!response.status) {
      console.error('[PayPal Validation] CRITICAL: Missing required field: status');
      result.missingFields.push('status');
      result.isValid = false;
    } else {
      console.log('[PayPal Validation] ✓ Status present:', response.status);
    }

    // Detail is optional - we can use fallback values
    if (!response.detail) {
      console.warn('[PayPal Validation] WARNING: detail object is missing (will use fallbacks)');
    } else {
      console.log('[PayPal Validation] ✓ Detail object present');
      if (!response.detail.invoice_number) {
        console.warn('[PayPal Validation] detail.invoice_number is missing, will use local invoice number as fallback');
      } else {
        console.log('[PayPal Validation] ✓ Invoice number present:', response.detail.invoice_number);
      }
    }

    if (!response.items || response.items.length === 0) {
      console.warn('[PayPal Validation] WARNING: items array is empty or missing');
    } else {
      console.log('[PayPal Validation] ✓ Items present:', response.items.length, 'items');
    }

    if (!response.amount) {
      console.warn('[PayPal Validation] WARNING: amount object is missing');
    } else {
      console.log('[PayPal Validation] ✓ Amount object present');
      console.log('[PayPal Validation]   - Currency:', response.amount.currency_code);
      console.log('[PayPal Validation]   - Value:', response.amount.value);
      if (response.amount.breakdown) {
        console.log('[PayPal Validation]   - Breakdown present:', Object.keys(response.amount.breakdown));
      }
    }

    if (!response.links || response.links.length === 0) {
      console.warn('[PayPal Validation] WARNING: links array is empty or missing');
    } else {
      console.log('[PayPal Validation] ✓ Links present:', response.links.length, 'links');
    }

    if (result.missingFields.length > 0) {
      console.error('[PayPal Validation] ===== VALIDATION FAILED =====');
      console.error('[PayPal Validation] Missing fields:', result.missingFields);
      console.error('[PayPal Validation] Available keys:', result.responseKeys);
    } else {
      console.log('[PayPal Validation] ===== VALIDATION PASSED =====');
      console.log('[PayPal Validation] All required fields are present');
    }

    return result;
  }
