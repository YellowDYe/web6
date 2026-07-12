import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, 
  Loader2,
  AlertCircle,
  AlertTriangle,
  Calendar,
  ChefHat,
  User,
  Printer
} from 'lucide-react';
import { WeekOption, RestrictionConflict, RawRestrictionData } from '../../types/kitchenOrder';
import { kitchenOrderService } from '../../services/kitchenOrderService';
import { RestrictionUtils } from '../../utils/restrictionUtils';
import WeekSelector from '../../components/kitchenOrders/WeekSelector';
import DishRestrictionTable from '../../components/kitchenOrders/DishRestrictionTable';

const Alergias: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedWeek, setSelectedWeek] = useState<WeekOption | null>(null);
  const [conflicts, setConflicts] = useState<RestrictionConflict[]>([]);
  const [rawData, setRawData] = useState<RawRestrictionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if returning from print preview with a selected week
  useEffect(() => {
    const state = location.state as any;
    if (state?.returnFromPrint && state?.selectedWeekId) {
      // Load the week that was selected when user went to print
      loadWeekById(state.selectedWeekId);
      // Clear the state to prevent re-triggering
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, navigate, location.pathname]);

  // Helper function to load a week by ID and set it as selected
  const loadWeekById = async (weekId: string) => {
    try {
      const weeks = await kitchenOrderService.getWeeks();
      const week = weeks.find(w => w.id === weekId);
      if (week) {
        setSelectedWeek(week);
      }
    } catch (err) {
      console.error('Error loading week by ID:', err);
    }
  };

  // Load restriction data when week is selected
  useEffect(() => {
    if (selectedWeek) {
      loadRestrictionData(selectedWeek.id);
    } else {
      setConflicts([]);
      setRawData(null);
    }
  }, [selectedWeek]);

  const loadRestrictionData = async (weekId: string) => {
    try {
      setLoading(true);
      setError(null);

      const restrictionData = await kitchenOrderService.getRawKitchenDataForRestrictions(weekId);
      setRawData(restrictionData);

      const detailedConflicts = RestrictionUtils.getDetailedConflicts(restrictionData);
      // Filter to only show actionable restrictions (Remove and Substitute)
      const filteredConflicts = RestrictionUtils.filterActionableConflicts(detailedConflicts);
      setConflicts(filteredConflicts);
    } catch (err) {
      console.error('Error loading restriction data:', err);
      setError('Error al cargar los datos de restricciones');
      setConflicts([]);
      setRawData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleWeekSelect = (week: WeekOption | null) => {
    setSelectedWeek(week);
  };


  const handleBackClick = () => {
    navigate('/cocina');
  };

  const handlePrintPlan = (planName: string) => {
    if (selectedWeek) {
      navigate(`/cocina/alergias/print/${selectedWeek.id}?plan=${encodeURIComponent(planName)}`);
    }
  };

  // Calculate summary statistics
  const totalConflicts = conflicts.length;
  const uniqueCustomers = new Set(conflicts.map(c => c.customer_name)).size;
  const uniqueDishes = new Set(conflicts.map(c => `${c.meal_plan_name}-${c.meal_type}-${c.day_of_week}`)).size;

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Operaciones de Cocina"
              title="Volver a Operaciones de Cocina"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                  Gestión de Alergias y Restricciones
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Monitorea restricciones dietéticas y alertas de alergias por semana
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
              {/* Week Selector */}
              <div className="flex-1">
                <WeekSelector
                  selectedWeek={selectedWeek}
                  onWeekSelect={handleWeekSelect}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-3 lg:px-4 py-3 rounded-xl flex items-center space-x-2 mx-1 lg:mx-0">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm lg:text-base">{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Analizando restricciones dietéticas...</span>
            </div>
          )}

          {/* No Week Selected State */}
          {!selectedWeek && !loading && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Selecciona una Semana
              </h3>
              <p className="text-gray-600">
                Elige una semana del menú para analizar las restricciones dietéticas y detectar posibles conflictos.
              </p>
            </div>
          )}

          {/* Content when week is selected */}
          {selectedWeek && !loading && (
            <>
              {/* Summary Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="bg-red-100 p-2 rounded-lg">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Conflictos</p>
                      <p className="text-xl font-bold text-red-600">{conflicts.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <User className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Clientes Afectados</p>
                      <p className="text-xl font-bold text-blue-600">
                        {new Set(conflicts.map(c => c.customer_name)).size}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="bg-orange-100 p-2 rounded-lg">
                      <ChefHat className="w-4 h-4 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Platillos Afectados</p>
                      <p className="text-xl font-bold text-orange-600">
                        {new Set(conflicts.map(c => `${c.meal_plan_name}-${c.meal_type}-${c.day_of_week}`)).size}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Success message when no conflicts */}
              {conflicts.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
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
               <DishRestrictionTable
                 conflicts={conflicts}
                 loading={loading}
                 selectedWeekName={selectedWeek?.week_name}
                 onPrintPlan={handlePrintPlan}
               />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Alergias;