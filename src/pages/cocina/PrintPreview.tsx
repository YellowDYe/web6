import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Printer, 
  Download,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { WeekOption, KitchenReport } from '../../types/kitchenOrder';
import { kitchenOrderService } from '../../services/kitchenOrderService';
import { KitchenOrderUtils } from '../../utils/kitchenOrderUtils';

const PrintPreview: React.FC = () => {
  const navigate = useNavigate();
  const { weekId } = useParams<{ weekId: string }>();
  const [searchParams] = useSearchParams();
  const mealType = searchParams.get('mealType') as 'breakfast' | 'lunch' | 'dinner' | 'colacionesAM' | 'colacionesPM';
  
  const [reportData, setReportData] = useState<KitchenReport | null>(null);
  const [weekName, setWeekName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Meal type titles mapping
  const mealTypeTitles = {
    breakfast: 'Desayunos',
    lunch: 'Comidas', 
    dinner: 'Cenas',
    colacionesAM: 'Colaciones AM',
    colacionesPM: 'Colaciones PM'
  };

  useEffect(() => {
    isMountedRef.current = true;
    
    // Create new abort controller for this effect
    abortControllerRef.current = new AbortController();
    
    if (weekId && mealType) {
      loadReportData();
    } else {
      if (isMountedRef.current) {
        setError('Parámetros de URL inválidos');
        setLoading(false);
      }
    }

    // Cleanup function
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [weekId, mealType]);

  // Add beforeunload event listener to handle page navigation/refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, []);
  const loadReportData = async () => {
    if (!weekId || !isMountedRef.current) return;

    try {
      if (isMountedRef.current) {
        setLoading(true);
        setError(null);
      }
      
      // Get week name first
      const weeks = await kitchenOrderService.getWeeks();
      const week = weeks.find(w => w.id === weekId);
      
      if (!isMountedRef.current) return;
      
      if (week) {
        setWeekName(week.week_name);
      }
      
      // Load kitchen report data
      const kitchenData = await kitchenOrderService.getKitchenReport(weekId);
      const transformedReport = KitchenOrderUtils.transformToReport(kitchenData);
      
      if (isMountedRef.current) {
        setReportData(transformedReport);
      }
    } catch (err) {
      // Only log error if not aborted and component is still mounted
      if (isMountedRef.current && !abortControllerRef.current?.signal.aborted) {
        console.error('Error loading report data:', err);
        setError('Error al cargar los datos del reporte');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleBackClick = () => {
    // Mark component as unmounted before navigation
    isMountedRef.current = false;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    // Navigate back with the week ID as state to maintain selection
    navigate('/cocina/lista-cocina', { 
      state: { 
        selectedWeekId: weekId,
        returnFromPrint: true 
      } 
    });
  };

  const handlePrint = () => {
    // Check if component is still mounted before printing
    if (!isMountedRef.current) return;
    
    try {
      // Use setTimeout to ensure print happens after any pending state updates
      setTimeout(() => {
        if (isMountedRef.current) {
          window.print();
        }
      }, 0);
    } catch (error) {
      // Only log error if component is still mounted
      if (isMountedRef.current) {
        console.error('Print error:', error);
      }
      // Don't show error to user as print cancellation is normal
    }
  };

  const handleDownloadPDF = async () => {
    try {
      if (!isMountedRef.current) return;
      
      // Check if html2pdf is available
      if (!(window as any).html2pdf) {
        if (isMountedRef.current) {
          alert('La funcionalidad de descarga PDF no está disponible. Por favor, usa la función de imprimir del navegador.');
        }
        return;
      }

      const element = document.querySelector('.print-content');
      if (!element) {
        if (isMountedRef.current) {
          alert('No se pudo encontrar el contenido para generar el PDF.');
        }
        return;
      }

      if (!isMountedRef.current) return;

      const options = {
        margin: [0.5, 0.5, 0.5, 0.5],
        filename: `lista-cocina-${mealTypeTitles[mealType]}-${weekName.replace(/\s+/g, '-')}.pdf`,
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
          orientation: 'landscape' 
        }
      };

      await (window as any).html2pdf().set(options).from(element).save();
    } catch (error) {
      if (isMountedRef.current) {
        console.error('Error generating PDF:', error);
        if (isMountedRef.current) {
          alert('Error al generar el PDF. Por favor, usa la función de imprimir del navegador.');
        }
      }
    }
  };

  // Get recipe name for a specific day and meal plan
  const getRecipeName = (day: string, mealPlan: string): string => {
    if (!reportData || !reportData[mealType]) return '';
    const mealPlanKey = mealPlan as keyof Omit<any, 'total'>;
    const dayData = reportData[mealType][day];
    return dayData?.[mealPlanKey]?.recipe_name || '';
  };

  // Get quantity for a specific day and meal plan
  const getQuantity = (day: string, mealPlan: string): number => {
    if (!reportData || !reportData[mealType]) return 0;
    const mealPlanKey = mealPlan as keyof Omit<any, 'total'>;
    const dayData = reportData[mealType][day];
    return dayData?.[mealPlanKey]?.quantity || 0;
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

  if (error || !reportData || !mealType) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'Datos no válidos para la vista previa'}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Lista de Cocina
          </button>
        </div>
      </div>
    );
  }

  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const mealPlans = ['balance', 'fitness', 'lowCarb'] as const;
  const mealPlanLabels = {
    balance: 'Balance',
    fitness: 'Fitness',
    lowCarb: 'Low Carb'
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header with controls - Hidden in print */}
      <div className="no-print bg-gray-50 shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200"
              aria-label="Volver a Lista de Cocina"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Vista Previa de Impresión
              </h1>
              <p className="text-sm text-gray-600">
                {mealTypeTitles[mealType]} - {weekName}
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

      {/* Print Preview Content */}
      <div className="print-content p-8" id="printable-content">
        {/* Meal Type Title - Only visible in print */}
        <div className="hidden print:block text-center mb-6" id="print-title">
          <h1 className="text-2xl font-bold text-black">
            {mealTypeTitles[mealType]}
          </h1>
        </div>

        {/* Print Table */}
        <div className="table-container overflow-x-auto">
          <table className="kitchen-print-table w-full border-collapse border-2 border-black" id="kitchen-table">
            <thead>
              <tr>
                <th className="day-column border border-black p-4 bg-gray-200 font-bold text-center text-black">
                  Día
                </th>
                <th className="meal-plan-column balance-cell border border-black p-4 bg-yellow-100 font-bold text-center text-black">
                  {mealPlanLabels.balance}
                </th>
                <th className="meal-plan-column fitness-cell border border-black p-4 bg-red-100 font-bold text-center text-black">
                  {mealPlanLabels.fitness}
                </th>
                <th className="meal-plan-column lowcarb-cell border border-black p-4 bg-green-100 font-bold text-center text-black">
                  {mealPlanLabels.lowCarb}
                </th>
                <th className="total-column border border-black p-4 bg-gray-200 font-bold text-center text-black">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day} className="no-page-break">
                  <td className="day-column border border-black p-4 bg-gray-50 font-bold text-center text-black">
                    {day}
                  </td>
                  {mealPlans.map(plan => {
                    const recipeName = getRecipeName(day, plan);
                    const quantity = getQuantity(day, plan);
                    
                    const cellClass = plan === 'balance' ? 'balance-cell' : 
                                    plan === 'fitness' ? 'fitness-cell' : 
                                    plan === 'lowCarb' ? 'lowcarb-cell' : '';
                    
                    return (
                      <td key={plan} className={`meal-plan-column ${cellClass} border border-black p-4 text-center text-black`}>
                        {recipeName ? (
                          <div className="space-y-2">
                            <div className="recipe-text font-bold text-black break-words">
                              {recipeName}
                            </div>
                            <div className="quantity-number text-2xl font-bold text-black bg-white border border-black p-2 rounded">
                              {quantity}
                            </div>
                          </div>
                        ) : (
                          <div className="empty-content text-gray-500 italic">-</div>
                        )}
                      </td>
                    );
                  })}
                  {/* Total Column */}
                  <td className="total-column border border-black p-4 bg-gray-100 text-center text-black">
                    <div className="quantity-number text-2xl font-bold text-black bg-white border border-black p-2 rounded">
                      {getQuantity(day, 'balance') + getQuantity(day, 'fitness') + getQuantity(day, 'lowCarb')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PrintPreview;