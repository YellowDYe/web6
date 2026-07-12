import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Loader as Loader2, CircleAlert as AlertCircle, ChefHat, Calendar, TriangleAlert as AlertTriangle, RefreshCw } from 'lucide-react';
import { WeekOption, KitchenReport } from '../../types/kitchenOrder';
import { kitchenOrderService } from '../../services/kitchenOrderService';
import { KitchenOrderUtils } from '../../utils/kitchenOrderUtils';
import WeekSelector from '../../components/kitchenOrders/WeekSelector';
import MealTypeTable from '../../components/kitchenOrders/MealTypeTable';
import ReportSummary from '../../components/kitchenOrders/ReportSummary';

const ListaCocina: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedWeek, setSelectedWeek] = useState<WeekOption | null>(null);
  const [reportData, setReportData] = useState<KitchenReport | null>(null);
  const [rawData, setRawData] = useState<any[]>([]);
  const [totalProcessedDishes, setTotalProcessedDishes] = useState<number>(0);
  const [summary, setSummary] = useState<any>(null);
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

  // Load report data when week is selected
  useEffect(() => {
    if (selectedWeek) {
      loadReportData(selectedWeek.id);
    } else {
      setReportData(null);
    }
  }, [selectedWeek]);

  const loadReportData = async (weekId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const kitchenData = await kitchenOrderService.getKitchenReport(weekId);
      setRawData(kitchenData);
      
      // Calculate total processed dishes from raw kitchen data
      const totalDishes = kitchenData.reduce((total, item) => total + (item.total_quantity || 0), 0);
      setTotalProcessedDishes(totalDishes);
      
      const transformedReport = KitchenOrderUtils.transformToReport(kitchenData);
      setReportData(transformedReport);
       
       // Calculate summary from transformed report
       const calculatedSummary = KitchenOrderUtils.calculateSummary(transformedReport);
       setSummary(calculatedSummary);
    } catch (err) {
      console.error('Error loading kitchen report:', err);
      setError('Error al cargar el reporte de cocina');
      setReportData(null);
      setRawData([]);
      setTotalProcessedDishes(0);
       setSummary(null);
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

  // Calculate summary if report data exists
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
                  Lista de Cocina
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Reporte semanal de órdenes de preparación por plan alimenticio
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
              <span className="ml-2 text-gray-600">Cargando reporte de cocina...</span>
            </div>
          )}

          {/* No Week Selected State */}
          {!selectedWeek && !loading && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Selecciona una Semana
              </h3>
              <p className="text-gray-600">
                Elige una semana para ver el reporte de órdenes de cocina
              </p>
            </div>
          )}

          {/* Report Content */}
          {reportData && summary && !loading && (
            <>
              {/* Summary Cards */}
              <ReportSummary
                summary={summary}
                totalProcessedDishes={totalProcessedDishes}
                selectedWeekName={selectedWeek?.week_name}
              />

              {/* Report Tables */}
              <div className="space-y-8">
                {/* Restriction Warnings */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 lg:p-6 mx-1 lg:mx-0">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="bg-yellow-100 p-2 rounded-lg">
                        <AlertTriangle className="w-5 h-5 text-yellow-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-yellow-900">
                          Gestión de Restricciones
                        </h3>
                        <p className="text-sm text-yellow-700">
                          Revisa posibles conflictos con restricciones dietéticas
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <button
                        onClick={() => navigate('/cocina/alergias')}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-medium transition-all duration-200 flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span className="hidden sm:inline">Ver Restricciones</span>
                        <span className="sm:hidden">Ver</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Breakfast Table */}
                <div className="relative">
                  <div id="desayunos-table">
                    <MealTypeTable
                      title="Desayunos"
                      data={reportData.breakfast}
                      loading={loading}
                      weekId={selectedWeek?.id}
                      mealTypeKey="breakfast"
                    />
                  </div>
                </div>

                {/* Lunch Table */}
                <div className="relative">
                  <div id="comidas-table">
                    <MealTypeTable
                      title="Comidas"
                      data={reportData.lunch}
                      loading={loading}
                      weekId={selectedWeek?.id}
                      mealTypeKey="lunch"
                    />
                  </div>
                </div>

                {/* Dinner Table */}
                <div className="relative">
                  <div id="cenas-table">
                    <MealTypeTable
                      title="Cenas"
                      data={reportData.dinner}
                      loading={loading}
                      weekId={selectedWeek?.id}
                      mealTypeKey="dinner"
                    />
                  </div>
                </div>

                {/* Colaciones AM Table */}
                <div className="relative">
                  <div id="colaciones-am-table">
                    <MealTypeTable
                      title="Colaciones AM"
                      data={reportData.colacionesAM}
                      loading={loading}
                      weekId={selectedWeek?.id}
                      mealTypeKey="colacionesAM"
                    />
                  </div>
                </div>

                {/* Colaciones PM Table */}
                <div className="relative">
                  <div id="colaciones-pm-table">
                    <MealTypeTable
                      title="Colaciones PM"
                      data={reportData.colacionesPM}
                      loading={loading}
                      weekId={selectedWeek?.id}
                      mealTypeKey="colacionesPM"
                    />
                  </div>
                </div>
              </div>

              {/* No Data State */}
              {summary && summary.totalQuantity === 0 && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center mt-8">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ChefHat className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay órdenes para esta semana
                  </h3>
                  <p className="text-gray-600">
                    No se encontraron órdenes de cocina para la semana seleccionada
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListaCocina;