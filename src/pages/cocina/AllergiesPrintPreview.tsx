import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, Download, Loader as Loader2, CircleAlert as AlertCircle, TriangleAlert as AlertTriangle, User, Package, ChefHat } from 'lucide-react';
import { WeekOption, RestrictionConflict, RawRestrictionData, CustomerGroupedRestriction } from '../../types/kitchenOrder';
import { kitchenOrderService } from '../../services/kitchenOrderService';
import { RestrictionUtils } from '../../utils/restrictionUtils';

const AllergiesPrintPreview: React.FC = () => {
  const navigate = useNavigate();
  const { weekId } = useParams<{ weekId: string }>();
  const [searchParams] = useSearchParams();
  const selectedPlan = searchParams.get('plan');
  
  const [conflicts, setConflicts] = useState<RestrictionConflict[]>([]);
  const [weekName, setWeekName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (weekId) {
      loadRestrictionData();
    } else {
      setError('ID de semana no válido');
      setLoading(false);
    }
  }, [weekId]);

  const loadRestrictionData = async () => {
    if (!weekId) return;

    try {
      setLoading(true);
      setError(null);

      // Get week name
      const weeks = await kitchenOrderService.getWeeks();
      const week = weeks.find(w => w.id === weekId);
      if (week) {
        setWeekName(week.week_name);
      }

      // Load restriction data
      const restrictionData = await kitchenOrderService.getRawKitchenDataForRestrictions(weekId);
      const detailedConflicts = RestrictionUtils.getDetailedConflicts(restrictionData);
      // Filter to only show actionable restrictions (Remove and Substitute)
      const filteredConflicts = RestrictionUtils.filterActionableConflicts(detailedConflicts);
      setConflicts(filteredConflicts);
    } catch (err) {
      console.error('Error loading restriction data:', err);
      setError('Error al cargar los datos de restricciones');
    } finally {
      setLoading(false);
    }
  };

  // Define logical order for sorting
  const daysOrder = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const mealsOrder = ['Desayuno', 'Colación AM', 'Comida', 'Colación PM', 'Cena'];

  // Filter conflicts by selected plan if specified
  const filteredConflicts = selectedPlan
    ? conflicts.filter(conflict => conflict.meal_plan_name === selectedPlan)
    : conflicts;

  // Group conflicts by customer using the utility
  const groupedByCustomer = useMemo(() => {
    return RestrictionUtils.groupConflictsByCustomer(filteredConflicts);
  }, [filteredConflicts]);

  // Flatten grouped data into a printable format sorted by day, meal, customer
  const getPrintableRows = (planName: string) => {
    const rows: Array<{
      day: string;
      meal: string;
      recipeName: string;
      customerGroup: CustomerGroupedRestriction;
    }> = [];

    const planMap = groupedByCustomer.get(planName);
    if (!planMap) return rows;

    daysOrder.forEach(day => {
      mealsOrder.forEach(meal => {
        const mealTypeMap = planMap.get(meal);
        if (!mealTypeMap) return;

        const customerGroups = mealTypeMap.get(day);
        if (!customerGroups || customerGroups.length === 0) return;

        customerGroups.forEach(customerGroup => {
          // Find the recipe name for this specific combination
          const matchingConflict = filteredConflicts.find(c =>
            c.day_of_week === day &&
            c.meal_type === meal &&
            c.meal_plan_name === planName &&
            c.customer_name === customerGroup.customer_name
          );

          const recipeName = matchingConflict?.recipe_name || 'N/A';

          rows.push({ day, meal, recipeName, customerGroup });
        });
      });
    });

    return rows;
  };

  const totalConflicts = filteredConflicts.length;
  const uniqueCustomers = new Set(filteredConflicts.map(c => c.customer_name)).size;

  const handleBackClick = () => {
    navigate('/cocina/alergias', {
      state: {
        selectedWeekId: weekId,
        returnFromPrint: true 
      } 
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!(window as any).html2pdf) {
      alert('La funcionalidad de descarga PDF no está disponible. Por favor, usa la función de imprimir del navegador.');
      return;
    }

    const element = document.querySelector('.allergies-print-content');
    if (!element) {
      alert('No se pudo encontrar el contenido para generar el PDF.');
      return;
    }

    try {
      const options = {
        margin: [0.5, 0.5, 0.5, 0.5],
        filename: `restricciones-${selectedPlan?.replace(/\s+/g, '-') || 'plan'}-${weekName?.replace(/\s+/g, '-') || 'semana'}.pdf`,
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

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Gestión de Alergias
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
              aria-label="Volver a Gestión de Alergias"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Vista Previa de Impresión - Restricciones Dietéticas
              </h1>
              <p className="text-sm text-gray-600">
                {weekName}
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
      <div className="allergies-print-content p-8" id="allergies-printable-content">
        {/* Header - Only visible in print */}
        <div className="print-only text-center mb-6" id="allergies-print-title">
          <h1 className="text-2xl font-bold text-black">
            Restricciones Dietéticas y Alergias{selectedPlan && ` - Plan ${selectedPlan}`}
          </h1>
          <h2 className="text-lg text-black mt-2">
            {weekName}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Total: {totalConflicts} conflicto{totalConflicts !== 1 ? 's' : ''} - {uniqueCustomers} cliente{uniqueCustomers !== 1 ? 's' : ''} afectado{uniqueCustomers !== 1 ? 's' : ''}
          </p>
        </div>

        {/* No Conflicts State */}
        {totalConflicts === 0 ? (
          <div className="text-center py-12">
            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <ChefHat className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              ¡Sin Conflictos Detectados!
            </h3>
            <p className="text-gray-600">
              Todas las recetas de esta semana son compatibles con las restricciones dietéticas de los clientes.
            </p>
          </div>
        ) : (
          /* Restrictions for Selected Plan or All Plans */
          <div className="allergies-list-container space-y-8">
            {selectedPlan ? (
              /* Single Plan View */
              <div className="plan-section">
                {/* Plan Header */}
                <div className={`plan-header p-4 rounded-lg mb-4 border-2 ${
                  selectedPlan === 'Balance' ? 'bg-yellow-100 border-yellow-300' :
                  selectedPlan === 'Fitness' ? 'bg-red-100 border-red-300' :
                  selectedPlan === 'Low Carb' ? 'bg-green-100 border-green-300' : 'bg-gray-100 border-gray-300'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${
                      selectedPlan === 'Balance' ? 'bg-yellow-500' :
                      selectedPlan === 'Fitness' ? 'bg-red-500' :
                      selectedPlan === 'Low Carb' ? 'bg-green-500' : 'bg-gray-500'
                    }`}></div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Plan {selectedPlan}
                    </h3>
                    <span className="text-sm text-gray-600">
                      {filteredConflicts.length} conflicto{filteredConflicts.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* Conflicts Table for Single Plan */}
                <div className="allergies-table-container">
                  <table className="allergies-print-table w-full border-collapse">
                    <thead>
                      <tr>
                        <th className="day-column">Día</th>
                        <th className="meal-column">Comida</th>
                        <th className="recipe-column">Receta</th>
                        <th className="customer-column">Cliente</th>
                        <th className="restrictions-column">Restricciones</th>
                        <th className="quantity-column">Cantidad</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getPrintableRows(selectedPlan).map((row, index) => (
                        <tr key={`${row.customerGroup.order_id}-${index}`} className="allergies-row">
                          <td className="day-column text-center">
                            {row.day}
                          </td>
                          <td className="meal-column text-center">
                            {row.meal}
                          </td>
                          <td className="recipe-column">
                            <span className="font-medium text-gray-900">{row.recipeName}</span>
                          </td>
                          <td className="customer-column">
                            <div className="flex items-center space-x-2">
                              <User className="w-3 h-3 text-gray-600 flex-shrink-0" />
                              <span className="font-medium">{row.customerGroup.customer_name}</span>
                            </div>
                          </td>
                          <td className="restrictions-column">
                            <div className="space-y-1">
                              {row.customerGroup.restrictions.map((restriction, rIndex) => {
                                const isInstruction = restriction.restriction_management?.toLowerCase() === 'instruction';
                                return (
                                  <div key={rIndex} className="text-xs">
                                    <span className={`font-medium ${isInstruction ? 'text-amber-800' : 'text-red-800'}`}>{restriction.ingredient_name}</span>
                                    {!isInstruction && (
                                      <>
                                        <span className="text-gray-500"> &bull; </span>
                                        <span className="text-orange-800">{restriction.restriction_management || 'No especificado'}</span>
                                        {restriction.substitute_ingredient_name && (
                                          <>
                                            <span className="text-gray-500"> &rarr; </span>
                                            <span className="text-green-800">{restriction.substitute_ingredient_name}</span>
                                          </>
                                        )}
                                      </>
                                    )}
                                    {isInstruction && (
                                      <span className="text-amber-600 ml-1 font-semibold">[INSTRUCCION ESPECIAL]</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                          <td className="quantity-column text-center">
                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                              {row.customerGroup.quantity}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* All Plans View */
              ['Balance', 'Fitness', 'Low Carb'].map(mealPlan => {
                const planRows = getPrintableRows(mealPlan);
                if (planRows.length === 0) return null;

                return (
                  <div key={mealPlan} className="plan-section">
                    {/* Plan Header */}
                    <div className={`plan-header p-4 rounded-lg mb-4 border-2 ${
                      mealPlan === 'Balance' ? 'bg-yellow-100 border-yellow-300' :
                      mealPlan === 'Fitness' ? 'bg-red-100 border-red-300' :
                      mealPlan === 'Low Carb' ? 'bg-green-100 border-green-300' : 'bg-gray-100 border-gray-300'
                    }`}>
                      <div className="flex items-center space-x-3">
                        <div className={`w-4 h-4 rounded-full ${
                          mealPlan === 'Balance' ? 'bg-yellow-500' :
                          mealPlan === 'Fitness' ? 'bg-red-500' :
                          mealPlan === 'Low Carb' ? 'bg-green-500' : 'bg-gray-500'
                        }`}></div>
                        <h3 className="text-lg font-bold text-gray-900">
                          Plan {mealPlan}
                        </h3>
                        <span className="text-sm text-gray-600">
                          {planRows.length} cliente{planRows.length !== 1 ? 's' : ''} afectado{planRows.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>

                    {/* Conflicts Table */}
                    <div className="allergies-table-container">
                      <table className="allergies-print-table w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="day-column">Día</th>
                            <th className="meal-column">Comida</th>
                            <th className="recipe-column">Receta</th>
                            <th className="customer-column">Cliente</th>
                            <th className="restrictions-column">Restricciones</th>
                            <th className="quantity-column">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {planRows.map((row, index) => (
                            <tr key={`${row.customerGroup.order_id}-${index}`} className="allergies-row">
                              <td className="day-column text-center">
                                {row.day}
                              </td>
                              <td className="meal-column text-center">
                                {row.meal}
                              </td>
                              <td className="recipe-column">
                                <span className="font-medium text-gray-900">{row.recipeName}</span>
                              </td>
                              <td className="customer-column">
                                <div className="flex items-center space-x-2">
                                  <User className="w-3 h-4 text-gray-600 flex-shrink-0" />
                                  <span className="font-medium">{row.customerGroup.customer_name}</span>
                                </div>
                              </td>
                              <td className="restrictions-column">
                                <div className="space-y-1">
                                  {row.customerGroup.restrictions.map((restriction, rIndex) => {
                                    const isInstruction = restriction.restriction_management?.toLowerCase() === 'instruction';
                                    return (
                                      <div key={rIndex} className="text-xs">
                                        <span className={`font-medium ${isInstruction ? 'text-amber-800' : 'text-red-800'}`}>{restriction.ingredient_name}</span>
                                        {!isInstruction && (
                                          <>
                                            <span className="text-gray-500"> &bull; </span>
                                            <span className="text-orange-800">{restriction.restriction_management || 'No especificado'}</span>
                                            {restriction.substitute_ingredient_name && (
                                              <>
                                                <span className="text-gray-500"> &rarr; </span>
                                                <span className="text-green-800">{restriction.substitute_ingredient_name}</span>
                                              </>
                                            )}
                                          </>
                                        )}
                                        {isInstruction && (
                                          <span className="text-amber-600 ml-1 font-semibold">[INSTRUCCION ESPECIAL]</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="quantity-column text-center">
                                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                  {row.customerGroup.quantity}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}

          </div>
        )}
      </div>
    </div>
  );
};

export default AllergiesPrintPreview;