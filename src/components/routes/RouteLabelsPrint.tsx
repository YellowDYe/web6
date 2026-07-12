import React, { useRef } from 'react';
import { X, Printer, FileDown } from 'lucide-react';
import { DeliveryOrder } from '../../types/delivery';
import { DeliveryDriver } from '../../types/deliveryDriver';

interface RouteLabelsPrintProps {
  ordersByDriver: { [driverId: string]: DeliveryOrder[]; unassigned: DeliveryOrder[] };
  availableDrivers: DeliveryDriver[];
  selectedDate: string;
  onClose: () => void;
}

interface LabelData {
  customerName: string;
  carrierNumber: string;
}

const RouteLabelsPrint: React.FC<RouteLabelsPrintProps> = ({
  ordersByDriver,
  availableDrivers,
  selectedDate,
  onClose,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const buildLabels = (): LabelData[] => {
    const all: LabelData[] = [];

    for (const driver of availableDrivers) {
      const orders = ordersByDriver[driver.driver_id] || [];
      const carrierDisplay = driver.carrier_number != null
        ? String(driver.carrier_number)
        : driver.driver_name;

      for (const order of orders) {
        all.push({
          customerName: order.order_customer_name,
          carrierNumber: carrierDisplay,
        });
      }
    }

    const unassigned = ordersByDriver.unassigned || [];
    for (const order of unassigned) {
      all.push({
        customerName: order.order_customer_name,
        carrierNumber: '0',
      });
    }

    all.sort((a, b) => a.customerName.localeCompare(b.customerName, 'es', { sensitivity: 'base' }));

    return all;
  };

  const labels = buildLabels();

  const LABELS_PER_ROW = 3;
  const LABELS_PER_PAGE = 30;

  const padded = [...labels];
  const remainder = padded.length % LABELS_PER_ROW;
  if (remainder !== 0) {
    for (let i = 0; i < LABELS_PER_ROW - remainder; i++) {
      padded.push({ customerName: '', carrierNumber: '' });
    }
  }

  const pages: LabelData[][] = [];
  for (let i = 0; i < padded.length; i += LABELS_PER_PAGE) {
    pages.push(padded.slice(i, i + LABELS_PER_PAGE));
  }

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const originalBody = document.body.innerHTML;
    document.body.innerHTML = printContent.innerHTML;
    window.print();
    document.body.innerHTML = originalBody;
    window.location.reload();
  };

  const handleExportPDF = async () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const html2pdf = (await import('html2pdf.js')).default;

    const opt = {
      margin: [0.5, 0.1875, 0.5, 0.1875],
      filename: `etiquetas-rutas-${selectedDate}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { scale: 3, useCORS: true },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
      pagebreak: { mode: 'avoid-all', before: '.page-break' },
    };

    await html2pdf().set(opt).from(printContent).save();
  };

  const formattedDate = new Date(selectedDate + 'T12:00:00').toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Etiquetas de Ruta</h2>
            <p className="text-sm text-gray-500 mt-0.5">{formattedDate} &mdash; {labels.length} etiqueta{labels.length !== 1 ? 's' : ''} &mdash; Formato Avery 5160</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExportPDF}
              disabled={labels.length === 0}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-900 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
            >
              <FileDown className="w-4 h-4" />
              <span>Exportar PDF</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={labels.length === 0}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-900 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
            <button
              onClick={onClose}
              className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-auto flex-1 bg-gray-100 p-6">
          {labels.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-gray-500 text-sm">No hay pedidos para esta fecha.</p>
            </div>
          ) : (
            <div ref={printRef}>
              <style>{`
                @media print {
                  @page {
                    size: letter portrait;
                    margin: 0.5in 0.1875in 0.5in 0.1875in;
                  }
                  body { margin: 0; padding: 0; }
                  .label-grid { width: 100%; }
                  .label-cell {
                    width: 2.625in;
                    height: 1in;
                    box-sizing: border-box;
                    border: none;
                    overflow: hidden;
                  }
                  .page-break { page-break-before: always; }
                }
              `}</style>

              {pages.map((page, pageIdx) => (
                <div
                  key={pageIdx}
                  className={pageIdx > 0 ? 'page-break' : ''}
                  style={{ marginBottom: '32px' }}
                >
                  <div
                    className="label-grid bg-white shadow-md"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      width: '8.25in',
                      margin: '0 auto',
                    }}
                  >
                    {page.map((label, idx) => (
                      <div
                        key={idx}
                        className="label-cell"
                        style={{
                          width: '2.625in',
                          height: '1in',
                          boxSizing: 'border-box',
                          padding: '0 10px',
                          border: '0.5px solid #ccc',
                          display: 'flex',
                          flexDirection: 'row',
                          alignItems: 'center',
                          overflow: 'hidden',
                          fontFamily: "'Arial Narrow', 'Helvetica Condensed', Arial, Helvetica, sans-serif",
                          color: '#000',
                          backgroundColor: '#fff',
                        }}
                      >
                        {label.customerName ? (
                          <>
                            <div
                              style={{
                                fontSize: '12pt',
                                fontWeight: '700',
                                lineHeight: '1.2',
                                overflow: 'hidden',
                                whiteSpace: 'normal',
                                wordBreak: 'break-word',
                                maxHeight: '2.4em',
                                flex: 1,
                                minWidth: 0,
                                color: '#000',
                                letterSpacing: '-0.01em',
                              }}
                            >
                              {label.customerName}
                            </div>
                            <div
                              style={{
                                width: '2px',
                                height: '0.6in',
                                backgroundColor: '#000',
                                flexShrink: 0,
                                marginLeft: '8px',
                                marginRight: '8px',
                              }}
                            />
                            <div
                              style={{
                                fontSize: '36pt',
                                fontWeight: '900',
                                lineHeight: '1',
                                textAlign: 'center',
                                color: '#000',
                                flexShrink: 0,
                                minWidth: '0.65in',
                                letterSpacing: '-0.02em',
                              }}
                            >
                              {label.carrierNumber}
                            </div>
                          </>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteLabelsPrint;
