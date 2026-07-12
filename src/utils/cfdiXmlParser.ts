export interface CfdiParsedData {
  subtotal: number;
  total: number;
  iva_trasladado: number | null;
  isr_retenido: number | null;
  iva_retenido: number | null;
  ieps_trasladado: number | null;
}

function extractAttr(xml: string, tag: string, attr: string): string {
  const tagPattern = new RegExp(`<[^>]*?${tag}[^>]*?>`, "i");
  const tagMatch = xml.match(tagPattern);
  if (!tagMatch) return "";
  const attrPattern = new RegExp(`${attr}="([^"]*)"`, "i");
  const attrMatch = tagMatch[0].match(attrPattern);
  return attrMatch ? attrMatch[1] : "";
}

export function parseCfdiXmlTaxes(xmlContent: string): CfdiParsedData {
  const subtotalStr = extractAttr(xmlContent, "cfdi:Comprobante", "SubTotal") ||
    extractAttr(xmlContent, "Comprobante", "SubTotal");
  const totalStr = extractAttr(xmlContent, "cfdi:Comprobante", "Total") ||
    extractAttr(xmlContent, "Comprobante", "Total");

  let ivaTrasladado: number | null = null;
  let isrRetenido: number | null = null;
  let ivaRetenido: number | null = null;
  let iepsTrasladado: number | null = null;

  const impuestosPattern = /<(?:cfdi:)?Impuestos[^>]*>[\s\S]*?<\/(?:cfdi:)?Impuestos>/gi;
  const matches = xmlContent.match(impuestosPattern);

  if (matches && matches.length > 0) {
    // Last Impuestos block is the comprobante-level one
    const impuestosBlock = matches[matches.length - 1];

    const trasladosPattern = /<(?:cfdi:)?Traslado[^/]*?Impuesto="([^"]*)"[^/]*?Importe="([^"]*)"[^/]*?\/?>/gi;
    let match;
    while ((match = trasladosPattern.exec(impuestosBlock)) !== null) {
      const impuesto = match[1];
      const importe = parseFloat(match[2] || "0");
      if (impuesto === "002") ivaTrasladado = (ivaTrasladado || 0) + importe;
      else if (impuesto === "003") iepsTrasladado = (iepsTrasladado || 0) + importe;
    }

    const retencionesPattern = /<(?:cfdi:)?Retencion[^/]*?Impuesto="([^"]*)"[^/]*?Importe="([^"]*)"[^/]*?\/?>/gi;
    while ((match = retencionesPattern.exec(impuestosBlock)) !== null) {
      const impuesto = match[1];
      const importe = parseFloat(match[2] || "0");
      if (impuesto === "001") isrRetenido = (isrRetenido || 0) + importe;
      else if (impuesto === "002") ivaRetenido = (ivaRetenido || 0) + importe;
    }

    if (ivaTrasladado === null && iepsTrasladado === null) {
      const totalTrasladados = extractAttr(impuestosBlock, "Impuestos", "TotalImpuestosTrasladados");
      if (totalTrasladados) ivaTrasladado = parseFloat(totalTrasladados);
    }
  }

  return {
    subtotal: parseFloat(subtotalStr || "0"),
    total: parseFloat(totalStr || "0"),
    iva_trasladado: ivaTrasladado,
    isr_retenido: isrRetenido,
    iva_retenido: ivaRetenido,
    ieps_trasladado: iepsTrasladado,
  };
}
