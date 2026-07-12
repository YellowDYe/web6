import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Loader as Loader2, CircleAlert as AlertCircle, Tag, Download } from 'lucide-react';
import { DeliveryLabelData } from '../../types/delivery';
import { deliveryService } from '../../services/deliveryService';
import DeliveryLabel from '../../components/labels/DeliveryLabel';

const Etiquetas: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const [labels, setLabels] = useState<DeliveryLabelData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const labelsPerPage = 10;

  const loadLabelsForDate = async (date: string) => {
    try {
      setLoading(true);
      setError(null);
      setCurrentPage(1);

      const labelsData = await deliveryService.getDeliveryLabelsForDate(date);
      const sortedLabels = [...labelsData].sort((a, b) => {
        const nameCompare = a.customer_name.localeCompare(b.customer_name, 'es', { sensitivity: 'base' });
        if (nameCompare !== 0) return nameCompare;
        if (!a.family_member_id) return -1;
        if (!b.family_member_id) return 1;
        return (a.family_member_name || '').localeCompare(b.family_member_name || '', 'es', { sensitivity: 'base' });
      });
      setLabels(sortedLabels);

      if (labelsData.length === 0) {
        setError('No se encontraron pedidos para la fecha seleccionada');
      }
    } catch (err) {
      console.error('Error generating labels:', err);
      setError('Error al generar las etiquetas de entrega');
      setLabels([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    navigate('/envios');
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
    setHasGenerated(false);
    setLabels([]);
    setError(null);
  };

  const handleGenerateLabels = async () => {
    if (!selectedDate) {
      setError('Por favor selecciona una fecha');
      return;
    }

    setHasGenerated(true);
    await loadLabelsForDate(selectedDate);
  };

  // Calculate pagination values
  const totalPages = Math.ceil(labels.length / labelsPerPage);
  const startIndex = (currentPage - 1) * labelsPerPage;
  const endIndex = startIndex + labelsPerPage;
  const currentLabels = labels.slice(startIndex, endIndex);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleDownloadArmadoCajas = () => {
    if (!(window as any).html2pdf) {
      alert('La funcionalidad de descarga PDF no está disponible. Por favor, inténtalo de nuevo en un navegador compatible.');
      return;
    }

    const allLabelsContainer = document.createElement('div');

    currentLabels.forEach((labelData, index) => {
      const labelDiv = document.createElement('div');

      labelDiv.className = 'pdf-single-page-break';

      labelDiv.style.cssText = `
        width: 99%;
        height: 95%;
        background-color: white;
        border: 0px solid #333;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        box-sizing: border-box;
        padding: 30px;
        font-family: Arial, sans-serif;
        color: #333;
        page-break-after: always;
        page-break-inside: avoid;
        break-after: page;
        break-inside: avoid;
      `;

      const formatDateForLabel = (dateString: string) => {
        const [year, initialMonth, initialDay] = dateString.split('-');
        const date = new Date(parseInt(year), parseInt(initialMonth) - 1, parseInt(initialDay));
        const weekday = date.toLocaleDateString('es-ES', { weekday: 'long' });
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const formattedYear = date.getFullYear().toString().slice(-2);
        return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} ${day}/${month}/${formattedYear}`;
      };

      const getMealTypeOrder = (mealType: string): number => {
        const order = { 'Desayuno': 1, 'Colación AM': 2, 'Comida': 3, 'Colación PM': 4, 'Cena': 5 };
        return order[mealType as keyof typeof order] || 999;
      };

      const getDayOrder = (day: string): number => {
        const order = { 'Lunes': 1, 'Martes': 2, 'Miércoles': 3, 'Jueves': 4, 'Viernes': 5 };
        return order[day as keyof typeof order] || 999;
      };

      const truncateText = (text: string, maxLength: number): string => {
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
      };

      labelDiv.innerHTML = `
        <!-- Header Section -->
        <div style="margin-bottom: 0px;">
          <!-- Row 1: Order Number, Dishes, Date -->
          <div style="
            display:flex;
            align-items:center;
            font-size:12px;
            font-weight:bold;
            margin-bottom: 0px;
            padding:2px;
            border-bottom:0px solid #ddd;
          ">
            <span style="flex:1; text-align:left;">${labelData.order_id}</span>
            <span style=" font-size:20px; flex:1; text-align:center;">${labelData.total_items} platillos</span>
            <span style="flex:1; text-align:right;">${formatDateForLabel(labelData.delivery_date)}</span>
          </div>

          <!-- Row 2: Customer Name -->
          <div style="
            font-size: 25px;
            font-weight: bold;
            margin-bottom: 0px;
            text-align: center;
            line-height: 1.1;
            padding: 4px ;
          ">
            ${labelData.customer_name}
          </div>

          <!-- Row 4: Customer Restrictions -->
          ${labelData.customer_restriction_names && labelData.customer_restriction_names.length > 0 ? `
            <div style="
              font-size: 12px;
              padding: 15px;
              border-radius: 4px;
              background: #f5f5f5;
              text-align: center;
              margin-bottom: 0px;
            ">
              <span style="font-weight: bold;">Restricciones:</span> ${labelData.customer_restriction_names.join(', ')}
            </div>

            <!-- Row 3: Delivery Driver -->
            <div style="
              font-size: 12px;
              font-weight: bold;
              padding: 5px;
              border-radius: 4px;
              background: #ffffff;
              text-align: center;
              margin-bottom: 0px;
            ">
              Repartidor: ${labelData.delivery_driver_name || 'Sin asignar'}
            </div>
          ` : ''}
        </div>

        <!-- Main Content: Two Columns for Days -->
        <div style="
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-content: flex-start;
          gap: 0px;
        ">
          ${Object.keys(labelData.items_by_day)
            .sort((a, b) => getDayOrder(a) - getDayOrder(b))
            .map(day => {
              const dayItems = labelData.items_by_day[day];
              const totalDishesForDay = dayItems.reduce((sum, item) => sum + item.quantity, 0);

              return `
                <div style="
                  width: 49%;
                  margin-bottom: 5px;
                  border: 1px solid #ddd;
                  border-radius: 4px;
                  padding: 10px;
                  box-sizing: border-box;
                  margin-right: 1px;
                ">
                  <!-- Day Header -->
                  <div style="
                    font-weight: bold;
                    font-size: 13px;
                    margin-bottom: 5px;
                    padding-bottom: 2px;
                    border-bottom: 1px solid #ccc;
                    color: #333;
                    text-align: center;
                  ">
                    ${day} - ${totalDishesForDay} platillos
                  </div>

                  <!-- Dishes for the Day -->
                  ${dayItems
                    .sort((a, b) => getMealTypeOrder(a.meal_type) - getMealTypeOrder(b.meal_type))
                    .map(item => `
                      <div style="
                        font-size: 12px;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 0 px;
                        padding: 1 px;
                        line-height: 1.6;
                      ">
                        <div style="flex: 1; display: flex; flex-direction: column; align-items: flex-start;">
                          <!-- first line -->
                          <div style="display: flex; align-items: center; flex-wrap: wrap;">
                            <span style="font-weight: bold;  font-size: 15px; margin-right: 0.02in;">${truncateText(item.meal_type, 12)}</span>
                            <span style="margin: 2px;">-</span>
                            <span style="margin-right: 2px;">${truncateText(item.recipe_name, 25)}</span>
                            <span style="margin: 2px;">-</span>
                            <span style="font-weight: bold;">${item.meal_plan_name}</span>
                          </div>
                        </div>

                        <span style="font-weight: bold; font-size: 16px;  text-align: right; margin-left: 2px;">${item.quantity}</span>
                      </div>

                      <!-- warning on its own line -->
                      ${
                        item.conflicting_ingredient_names && item.conflicting_ingredient_names.length > 0
                          ? `
                            <div style="margin-top: 3px; display: flex; align-items: center;">
                              <span style="color: #000000; font-size: 9px; margin-right: 1px;">⚠</span>
                              <span style="color: #000000; font-size: 11px; line-height: 1.1;">
                                ${item.conflicting_ingredient_names.join(', ')}
                              </span>
                            </div>
                          `
                          : ''
                      }
                    `).join('')}
                </div>
              `;
            }).join('')}
        </div>

               <!-- Footer: Order Notes -->
        ${labelData.order_notes ? `
          <div style="
            margin-top: 5px;
            padding: 5px;
            background: #d3d3d3;
            border: 1px solid #ffc107;
            border-radius: 4px;
            font-size: 12px;
            color: #000000;
            text-align: center;
          ">
            <span style="font-weight: bold;">Notas del pedido: ${labelData.order_notes}</span>
          </div>
        ` : ''}

        <!-- Footer: Delivery Instructions -->
        ${labelData.delivery_instructions ? `
          <div style="
            margin-top: 5px;
            padding: 5px;
            background: #fff3cd;
            border: 1px solid #ffc107;
            border-radius: 4px;
            font-size: 10px;
            color: #856404;
            text-align: center;
          ">
            <span style="font-weight: bold;">Instrucciones: ${labelData.delivery_instructions}</span>
          </div>
        ` : ''}
      `;

      allLabelsContainer.appendChild(labelDiv);
    });

    document.body.appendChild(allLabelsContainer);

    const options = {
      margin: [0, 0, 0, 0],
      filename: `armado-cajas-${selectedDate}-pagina-${currentPage}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        useCORS: true,
        letterRendering: true,
        allowTaint: true,
        logging: false,
        scale: 4,
      },
      jsPDF: {
        unit: 'in',
        format: [8.5, 11],
        orientation: 'portrait'
      },
      pagebreak: {
        mode: ['css', 'legacy'],
        after: '.pdf-single-page-break',
        avoid: '.no-page-break'
      }
    };

    (window as any).html2pdf().set(options).from(allLabelsContainer).save().then(() => {
      document.body.removeChild(allLabelsContainer);
    }).catch((error: any) => {
      console.error('Error generating PDF:', error);
      alert('Error al generar el PDF. Por favor, inténtalo de nuevo.');
      if (document.body.contains(allLabelsContainer)) {
        document.body.removeChild(allLabelsContainer);
      }
    });
  };

  const formatDate = (dateString: string) => {
    const [year, initialMonth, initialDay] = dateString.split('-');
    const date = new Date(parseInt(year), parseInt(initialMonth) - 1, parseInt(initialDay));
    const weekday = date.toLocaleDateString('es-ES', { weekday: 'long' });
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const formattedYear = date.getFullYear().toString().slice(-2);
    return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} ${day}/${month}/${formattedYear}`;
  };

  const formatDateOriginal = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8 no-print">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Control de Envíos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Hojas de Pedido
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Genera etiquetas de envío para pedidos programados
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 lg:px-8 no-print">
        <div className="w-full">
          {/* Date Selection and Controls */}
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="bg-secondary-100 p-2 rounded-lg">
                <Tag className="w-5 h-5 text-secondary-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                Seleccionar Fecha de Entrega
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-end">
              {/* Date Selector */}
              <div className="lg:col-span-3">
                <label htmlFor="delivery_date" className="block text-sm font-medium text-gray-700 mb-2">
                  Elige una fecha de entrega
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="date"
                    id="delivery_date"
                    value={selectedDate}
                    onChange={handleDateChange}
                    disabled={loading}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Selecciona la fecha para generar etiquetas de todos los pedidos programados para entrega
                </p>
              </div>
            </div>

            {/* Generate Button */}
            <div className="mt-6">
              <button
                onClick={handleGenerateLabels}
                disabled={loading || !selectedDate}
                className="w-full bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generando...</span>
                  </>
                ) : (
                  <>
                    <Tag className="w-5 h-5" />
                    <span>Crear Etiquetas</span>
                  </>
                )}
              </button>
            </div>

            {/* Selected Date Display */}
            {selectedDate && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Fecha seleccionada:</span> {formatDate(selectedDate)}
                </p>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {/* Results Section */}
          {hasGenerated && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
              <div className="bg-gray-50 border-b border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Etiquetas Generadas
                    </h3>
                    <p className="text-sm text-gray-600">
                      Mostrando {startIndex + 1}-{Math.min(endIndex, labels.length)} de {labels.length} etiqueta{labels.length !== 1 ? 's' : ''} para {formatDate(selectedDate)}
                    </p>
                  </div>

                  {labels.length > 0 && (
                    <div className="flex items-center space-x-3">
                      {/* Pagination Controls */}
                      {totalPages > 1 && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1}
                            className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white rounded text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Anterior
                          </button>
                          <span className="text-sm text-gray-600">
                            Página {currentPage} de {totalPages}
                          </span>
                          <button
                            onClick={handleNextPage}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white rounded text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Siguiente
                          </button>
                        </div>
                      )}

                      <button
                        onClick={handleDownloadArmadoCajas}
                        className="flex items-center space-x-2 px-4 py-2 bg-secondary-500 hover:bg-secondary-600 text-white rounded-lg transition-colors"
                        title={`Descargar PDF de armado de cajas (página ${currentPage})`}
                      >
                        <Download className="w-4 h-4" />
                        <span>Armado de Cajas</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {labels.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Tag className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay pedidos para esta fecha
                  </h3>
                  <p className="text-gray-600">
                    0 etiquetas para {formatDateOriginal(selectedDate)}
                  </p>
                </div>
              ) : (
                <div className="p-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 labels-container">
                    {currentLabels.map((labelData) => (
                      <DeliveryLabel
                        key={labelData.order_id}
                        labelData={labelData}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Instructions */}
          {!hasGenerated && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <Tag className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-blue-900 mb-2">
                    Instrucciones de Uso
                  </h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• <strong>Selecciona una fecha</strong> para ver todos los pedidos programados para entrega</li>
                    <li>• <strong>Genera etiquetas</strong> para crear etiquetas de entrega compactas y claras</li>
                    <li>• <strong>Armado de Cajas</strong> descarga un PDF con una etiqueta por página para imprimir</li>
                    <li>• <strong>Usa la paginación</strong> para navegar entre grupos de etiquetas cuando hay muchas</li>
                    <li>• <strong>Cada etiqueta incluye</strong> información del cliente, repartidor, fecha y detalles del pedido organizados por día</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Etiquetas;
