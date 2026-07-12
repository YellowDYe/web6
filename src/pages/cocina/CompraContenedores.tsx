import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader as Loader2, CircleAlert as AlertCircle, Package, Calendar, DollarSign, Layers, Hash } from 'lucide-react';
import { WeekOption } from '../../types/kitchenOrder';
import { containerPurchaseService, WeekContainerData } from '../../services/containerPurchaseService';
import WeekSelector from '../../components/kitchenOrders/WeekSelector';

const CompraContenedores: React.FC = () => {
  const navigate = useNavigate();
  const [selectedWeek, setSelectedWeek] = useState<WeekOption | null>(null);
  const [data, setData] = useState<WeekContainerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedWeek) {
      loadData(selectedWeek.id);
    } else {
      setData(null);
    }
  }, [selectedWeek]);

  const loadData = async (weekId: string) => {
    try {
      setLoading(true);
      setError(null);
      const result = await containerPurchaseService.getContainerListForWeek(weekId);
      setData(result);
    } catch (err: any) {
      console.error('Error loading container list:', err);
      setError(err.message || 'Error al cargar la lista de contenedores');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);

  return (
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/cocina')}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Compra Contenedores
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Contenedores necesarios para las recetas de la semana
              </p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          <div className="mb-8">
            <WeekSelector
              selectedWeek={selectedWeek}
              onWeekSelect={setSelectedWeek}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando contenedores...</span>
            </div>
          )}

          {!selectedWeek && !loading && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Selecciona una Semana
              </h3>
              <p className="text-gray-600">
                Elige una semana para ver los contenedores necesarios
              </p>
            </div>
          )}

          {data && !loading && (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="bg-teal-100 p-2 rounded-lg">
                      <Layers className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">Tipos</p>
                      <p className="text-2xl font-bold text-gray-900">{data.summary.total_types}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">Tipos de contenedor distintos</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Hash className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">Unidades</p>
                      <p className="text-2xl font-bold text-gray-900">{data.summary.total_units.toLocaleString()}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">Total de contenedores necesarios</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <DollarSign className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">Costo Total</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(data.summary.total_cost)}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">Costo estimado de contenedores</p>
                </div>
              </div>

              {/* Table */}
              {data.items.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Package className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay contenedores para esta semana
                  </h3>
                  <p className="text-gray-600">
                    No se encontraron recetas con contenedores asignados para la semana seleccionada
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Contenedor
                          </th>
                          <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Cantidad
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Costo Unitario
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Costo Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {data.items.map((item) => (
                          <tr key={item.container_id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="bg-teal-50 p-1.5 rounded-lg">
                                  <Package className="w-4 h-4 text-teal-600" />
                                </div>
                                <span className="font-medium text-gray-900">{item.container_name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-blue-50 text-blue-700">
                                {item.total_quantity.toLocaleString()}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right text-gray-600">
                              {formatCurrency(item.unit_cost)}
                            </td>
                            <td className="px-6 py-4 text-right font-semibold text-gray-900">
                              {formatCurrency(item.total_cost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-gray-50 border-t border-gray-200">
                          <td className="px-6 py-4 font-semibold text-gray-900">Total</td>
                          <td className="px-6 py-4 text-center font-semibold text-gray-900">
                            {data.summary.total_units.toLocaleString()}
                          </td>
                          <td className="px-6 py-4"></td>
                          <td className="px-6 py-4 text-right font-bold text-gray-900">
                            {formatCurrency(data.summary.total_cost)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompraContenedores;
