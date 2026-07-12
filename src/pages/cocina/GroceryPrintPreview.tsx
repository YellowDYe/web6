import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Printer, 
  Download,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { WeekGroceryData } from '../../types/groceryList';
import { groceryListService } from '../../services/groceryListService';

const GroceryPrintPreview: React.FC = () => {
  const navigate = useNavigate();
  const { weekId } = useParams<{ weekId: string }>();
  
  const [groceryData, setGroceryData] = useState<WeekGroceryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    abortControllerRef.current = new AbortController();
    
    if (weekId) {
      loadGroceryData();
    } else {
      if (isMountedRef.current) {
        setError('ID de semana no válido');
        setLoading(false);
      }
    }

    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [weekId]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      // Cleanup on page unload
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const loadGroceryData = async () => {
    if (!weekId) return;

    try {
      setLoading(true);
      setError(null);
      
      const data = await groceryListService.getGroceryListForWeek(weekId);
      setGroceryData(data);
    } catch (err) {
      console.error('Error loading grocery data:', err);
      setError('Error al cargar los datos de la lista de compras');
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    // Navigate back to Lista de Compras with the week ID as state to maintain selection
    navigate('/cocina/lista-compras', {
      state: {
        selectedWeekId: weekId,
        returnFromPrint: true 
      } 
    });
  };

  const handlePrint = () => {
    // Simple print without component lifecycle checks
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!(window as any).html2pdf) {
      alert('La funcionalidad de descarga PDF no está disponible. Por favor, usa la función de imprimir del navegador.');
      return;
    }

    const element = document.querySelector('.grocery-print-content');
    if (!element) {
      alert('No se pudo encontrar el contenido para generar el PDF.');
      return;
    }

    try {
      const options = {
        margin: [0.5, 0.5, 0.5, 0.5],
        filename: `lista-compras-${groceryData?.week_name?.replace(/\s+/g, '-') || 'semana'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2,
          useCORS: true,
          letterRendering: true,
          allowTaint: true,
          logging: false
        },
        jsPDF: { 
          unit: 'in', 
          format: 'letter', 
          orientation: 'portrait' 
        }
      };

      await (window as any).html2pdf().set(options).from(element).save();
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error al generar el PDF. Por favor, usa la función de imprimir del navegador.');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatQuantity = (quantity: number) => {
    return `${quantity.toFixed(2)} kg`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando vista previa...</span>
        </div>
      </div>
    );
  }

  if (error || !groceryData) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'No se pudieron cargar los datos'}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Lista de Compras
          </button>
        </div>
      </div>
    );
  }

  // Group items by supplier for better organization
  const itemsBySupplier = groceryData.grocery_items.reduce((groups, item) => {
    const supplier = item.supplier_name || 'Sin proveedor';
    if (!groups[supplier]) {
      groups[supplier] = [];
    }
    groups[supplier].push(item);
    return groups;
  }, {} as Record<string, typeof groceryData.grocery_items>);

  return (
    <div className="min-h-screen bg-white">
      {/* Header with controls - Hidden in print */}
      <div className="no-print bg-gray-50 shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200"
              aria-label="Volver a Lista de Compras"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Vista Previa de Impresión - Lista de Compras
              </h1>
              <p className="text-sm text-gray-600">
                {groceryData.week_name}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={handleDownloadPDF}
              className="flex items-center space-x-2 px-4 py-2 bg-secondary-500 hover:bg-secondary-600 text-white rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Descargar PDF</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Print Content */}
      <div className="grocery-print-content p-8" id="grocery-printable-content">
        {/* Header - Only visible in print */}
        <div className="print-only text-center mb-6" id="grocery-print-title">
          <h1 className="text-2xl font-bold text-black">
            Lista de Compras
          </h1>
          <h2 className="text-lg text-black mt-2">
            {groceryData.week_name}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Total: {groceryData.grocery_items.length} ingredientes - {formatCurrency(groceryData.summary.total_cost)}
          </p>
        </div>

        {/* Grocery List by Supplier */}
        <div className="grocery-list-container space-y-6">
          {Object.entries(itemsBySupplier).map(([supplier, items]) => (
            <div key={supplier} className="supplier-section">
              {/* Supplier Header */}
              <div className="supplier-header bg-gray-100 p-4 rounded-lg mb-4 border-b-2 border-gray-300">
                <h3 className="text-lg font-bold text-gray-900">
                  {supplier}
                </h3>
                <p className="text-sm text-gray-600">
                  {items.length} ingrediente{items.length !== 1 ? 's' : ''} - 
                  Total: {formatCurrency(items.reduce((sum, item) => sum + item.total_cost, 0))}
                </p>
              </div>

              {/* Items Table */}
              <div className="grocery-table-container">
                <table className="grocery-print-table w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="category-column">Categoría</th>
                      <th className="ingredient-column">Ingrediente</th>
                      <th className="quantity-column">Cantidad</th>
                      <th className="cost-column">Costo/Kg</th>
                      <th className="total-column">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={`${item.ingredient_id}-${index}`} className="grocery-row">
                        <td className="category-column">
                          {item.category_name || 'Sin categoría'}
                        </td>
                        <td className="ingredient-column font-medium">
                          {item.ingredient_name}
                        </td>
                        <td className="quantity-column text-center font-bold">
                          {formatQuantity(item.total_quantity)}
                        </td>
                        <td className="cost-column text-center">
                          {formatCurrency(item.ingredient_cost)}
                        </td>
                        <td className="total-column text-center font-bold">
                          {formatCurrency(item.total_cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {/* Summary Section */}
          <div className="summary-section bg-gray-50 p-6 rounded-lg border-2 border-gray-300 mt-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Resumen Total</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Ingredientes</p>
                <p className="text-2xl font-bold text-gray-900">{groceryData.summary.total_items}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Cantidad Total</p>
                <p className="text-2xl font-bold text-gray-900">{formatQuantity(groceryData.summary.total_quantity)}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Proveedores</p>
                <p className="text-2xl font-bold text-gray-900">{groceryData.summary.suppliers_count}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Costo Total</p>
                <p className="text-2xl font-bold text-primary-600">{formatCurrency(groceryData.summary.total_cost)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroceryPrintPreview;