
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
      setCurrentPage(1); // Reset to first page when loading new data
      
      const labelsData = await deliveryService.getDeliveryLabelsForDate(date);
      setLabels(labelsData);
      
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
  const handleDownloadPDF = () => {
    if (!(window as any).html2pdf) {
      alert('La funcionalidad de descarga PDF no está disponible. Por favor, inténtalo de nuevo en un navegador compatible.');
      return;
    }

    // Create main container for all labels
    const allLabelsContainer = document.createElement('div');
    
    // Generate HTML for each label
    currentLabels.forEach((labelData, index) => {
      const labelDiv = document.createElement('div');
      
      // Add class for programmatic page breaks
      labelDiv.className = 'pdf-page-break';
      
      // Build CSS string conditionally
      
      labelDiv.style.cssText = `
        width: 576px;
        height: 576px;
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
      `;

      // Helper functions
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
  <span style="flex:1; text-align:center;">${labelData.total_items} platillos</span>
  <span style="flex:1; text-align:right;">${formatDateForLabel(labelData.delivery_date)}</span>
</div>
          
          
          <!-- Row 2: Customer Name -->
          <div style="
            font-size: 23px; 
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
            font-size: 9px; 
            font-weight: bold; 
            padding: 5px; 
            border-radius: 4px; 
            background: #f5f5f5;
            text-align: center;
            margin-bottom: 0px;
          ">
            Restricciones: ${labelData.customer_restriction_names.join(', ')}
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
                  width: 48%;
                  margin-bottom: 0px;
                  border: 1px solid #ddd;
                  border-radius: 4px;
                  padding: 5px;
                  box-sizing: border-box;
                  margin-right: 1px;
                ">
                  <!-- Day Header -->
                  <div style="
                    font-weight: bold; 
                    font-size: 11px; 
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
                        font-size: 11px; 
                        display: flex; 
                        justify-content: space-between; 
                        align-items: center; 
                        margin-bottom: 0 px;
                        padding: 1 px;
                        line-height: 1.2;
                      ">
 <div style="flex: 1; display: flex; flex-direction: column; align-items: flex-start;">
  <!-- first line -->
  <div style="display: flex; align-items: center; flex-wrap: wrap;">
    <span style="font-weight: bold;  font-size: 10px; margin-right: 0.02in;">${truncateText(item.meal_type, 8)}</span>
    <span style="margin: 2px;">-</span>
    <span style="margin-right: 2px;">${truncateText(item.recipe_name, 20)}</span>
    <span style="margin: 2px;">-</span>
    <span>${item.meal_plan_name}</span>
  </div>

</div>

                        <span style="font-weight: bold; font-size: 12px;  text-align: right; margin-left: 2px;">${item.quantity}</span>
                      </div>
                      
  <!-- warning on its own line -->
  ${
    item.conflicting_ingredient_names && item.conflicting_ingredient_names.length > 0
      ? `
        <div style="margin-top: 3px; display: flex; align-items: center;">
          <span style="color: #000000; font-size: 9px; margin-right: 1px;">⚠</span>
          <span style="color: #000000; font-size: 9px; line-height: 1.1;">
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

    // Append to body temporarily for html2pdf to render
    document.body.appendChild(allLabelsContainer);

    const options = {
      margin: [0, 0, 0, 0], // No margins for exact fit
      filename: `etiqueta-${selectedDate}-pagina-${currentPage}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        useCORS: true,
        letterRendering: true,
        allowTaint: true,
        logging: false,
        scale: 2,
      },
      jsPDF: {
        unit: 'in',
        format: [6, 8], // Custom format: 6 inches wide, 8 inches high
        orientation: 'portrait'
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    (window as any).html2pdf().set(options).from(allLabelsContainer).save().then(() => {
      // Clean up the temporary container after PDF generation
      document.body.removeChild(allLabelsContainer);
    }).catch((error: any) => {
      console.error('Error generating PDF:', error);
      alert('Error al generar el PDF. Por favor, inténtalo de nuevo.');
      // Clean up the temporary container in case of error
      if (document.body.contains(allLabelsContainer)) {
        document.body.removeChild(allLabelsContainer);
      }
    });
  };

  // Helper functions for sorting and formatting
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
                Generar Etiquetas de Entrega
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
                        onClick={handleDownloadPDF}
                        className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                        title={`Descargar PDF de etiquetas (página ${currentPage})`}
                      >
                        <Download className="w-4 h-4" />
                        <span>Descargar PDF</span>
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
                    <li>• <strong>Descarga el PDF</strong> para imprimir las etiquetas (máximo 10 por PDF)</li>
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