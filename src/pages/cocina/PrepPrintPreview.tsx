import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Printer, 
  Download,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { WeekPrepData } from '../../types/prepList';
import { prepListService } from '../../services/prepListService';

const PrepPrintPreview: React.FC = () => {
  const navigate = useNavigate();
  const { weekId } = useParams<{ weekId: string }>();
  
  const [prepData, setPrepData] = useState<WeekPrepData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    abortControllerRef.current = new AbortController();
    
    if (weekId) {
      loadPrepData();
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

  const loadPrepData = async () => {
    if (!weekId) return;

    try {
      setLoading(true);
      setError(null);
      
      const data = await prepListService.getPrepListForWeek(weekId);
      setPrepData(data);
    } catch (err) {
      console.error('Error loading prep data:', err);
      setError('Error al cargar los datos de la lista de preparación');
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    // Navigate back to Prep with the week ID as state to maintain selection
    navigate('/cocina/prep', {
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

    const element = document.querySelector('.prep-print-content');
    if (!element) {
      alert('No se pudo encontrar el contenido para generar el PDF.');
      return;
    }

    try {
      const options = {
        margin: [0.5, 0.5, 0.5, 0.5],
        filename: `lista-preparacion-${prepData?.week_name?.replace(/\s+/g, '-') || 'semana'}.pdf`,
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

  const formatQuantity = (quantity: number, unit?: string) => {
    const resolvedUnit = unit?.trim() || 'kg';
    return `${quantity.toFixed(2)} ${resolvedUnit}`;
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

  if (error || !prepData) {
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
            Volver a Lista de Preparación
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header with controls - Hidden in print */}
      <div className="no-print bg-gray-50 shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200"
              aria-label="Volver a Lista de Preparación"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Vista Previa de Impresión - Lista de Preparación
              </h1>
              <p className="text-sm text-gray-600">
                {prepData.week_name}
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
      <div className="prep-print-content p-8" id="prep-printable-content">
        {/* Header - Only visible in print */}
        <div className="print-only text-center mb-6" id="prep-print-title">
          <h1 className="text-2xl font-bold text-black">
            Lista de Preparación (Prep)
          </h1>
          <h2 className="text-lg text-black mt-2">
            {prepData.week_name}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Total: {prepData.prep_items.length} procesos - {formatQuantity(prepData.summary.total_quantity)}
          </p>
        </div>

        {/* Simple Prep List Table */}
        <div className="prep-list-container">
          <div className="prep-table-container">
            <table className="prep-print-table w-full border-collapse">
              <thead>
                <tr>
                  <th className="category-column">Categoría</th>
                  <th className="ingredient-column">Ingrediente</th>
                  <th className="process-column">Proceso</th>
                  <th className="quantity-column">Cantidad</th>
                  <th className="description-column">Descripción</th>
                </tr>
              </thead>
              <tbody>
                {prepData.prep_items.map((item, index) => (
                  <tr key={`${item.ingredient_id}-${item.cooking_step_id}-${index}`} className="prep-row">
                    <td className="category-column">
                      {item.category_name || 'Sin categoría'}
                    </td>
                    <td className="ingredient-column font-medium">
                      {item.ingredient_name}
                    </td>
                    <td className="process-column font-medium">
                      {item.cooking_step_name}
                    </td>
                    <td className="quantity-column text-center font-bold">
                      {formatQuantity(item.total_quantity, item.unit)}
                    </td>
                    <td className="description-column">
                      {item.cooking_step_description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrepPrintPreview;