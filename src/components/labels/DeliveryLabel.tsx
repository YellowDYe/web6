import React from 'react';
import { Calendar, Package, TriangleAlert as AlertTriangle } from 'lucide-react';
import { DeliveryLabelData } from '../../types/delivery';

interface DeliveryLabelProps {
  customer_restriction_names?: string[];
  labelData: DeliveryLabelData;
  className?: string;
}

const DeliveryLabel: React.FC<DeliveryLabelProps> = ({ labelData, className = '' }) => {
  const formatDateShort = (dateString: string) => {
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit'
    });
  };

  const getMealTypeOrder = (mealType: string): number => {
    const order = {
      'Desayuno': 1,
      'Colación AM': 2,
      'Comida': 3,
      'Colación PM': 4,
      'Cena': 5
    };
    return order[mealType as keyof typeof order] || 999;
  };

  const getDayOrder = (day: string): number => {
    const order = {
      'Lunes': 1,
      'Martes': 2,
      'Miércoles': 3,
      'Jueves': 4,
      'Viernes': 5,
      'Sábado': 6,
      'Domingo': 7
    };
    return order[day as keyof typeof order] || 999;
  };

  // Sort days by week order
  const sortedDays = Object.keys(labelData.items_by_day).sort((a, b) => 
    getDayOrder(a) - getDayOrder(b)
  );

  return (
    <div className={`delivery-label bg-white border-2 border-gray-300 rounded-xl overflow-hidden shadow-lg ${className}`}>
      {/* Logo Header */}
      <div className="bg-gray-100 border-b border-gray-300 p-2 text-center">
        <img 
          src="public/logo-hd-rojo copy.gif"
          alt="Hola Dieta Logo" 
          className="h-6 w-auto mx-auto"
          onError={(e) => {
            // Fallback to text logo if image fails
            e.currentTarget.style.display = 'none';
            const fallback = e.currentTarget.nextElementSibling as HTMLElement;
            if (fallback) fallback.style.display = 'block';
          }}
        />
        <div className="hidden text-primary-600 font-bold text-sm">
          Hola Dieta
        </div>
      </div>

      {/* Header Section */}
      <div className="p-3 space-y-2">
        {/* Row 1: Delivery Date - Total dishes */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-gray-900">
            {formatDateShort(labelData.delivery_date)}
          </span>
          <span className="text-sm font-bold text-gray-900">
            {labelData.total_items} platillos
          </span>
        </div>
        
        {/* Row 2: Customer Name (Bigger) */}
        <div className="text-center">
          <h2 className="text-lg font-bold text-gray-900">
            {labelData.customer_name}
          </h2>
        </div>

                {/* Customer Restrictions */}
        {labelData.customer_restriction_names && labelData.customer_restriction_names.length > 0 && (
          <div className="text-center">
            <span className="
        block                   
        text-[12px]
        leading-[14px]         
        text-gray-700
        whitespace-normal       
        break-words             
        mx-auto
        max-w-full              
      ">
              Restricciones: {labelData.customer_restriction_names.join(', ')}
            </span>
          </div>
        )}
        
        {/* Row 3: Delivery Driver */}
        <div className="text-center">
          <span className="text-sm font-semibold text-gray-700">
            Repartidor: {labelData.delivery_driver_name || 'Sin asignar'}
            {labelData.delivery_driver_number != null && (
              <span className="ml-1 text-xs font-bold text-white bg-gray-700 px-1.5 py-0.5 rounded">
                #{labelData.delivery_driver_number}
              </span>
            )}
          </span>
        </div>

      </div>

      {/* Order Items by Day */}
      <div className="p-3 pt-0 space-y-2">
        {sortedDays.map((day) => {
          const dayItems = labelData.items_by_day[day];
          // Sort items by meal type order
          const sortedItems = [...dayItems].sort((a, b) => 
            getMealTypeOrder(a.meal_type) - getMealTypeOrder(b.meal_type)
          );

          return (
            <div key={day} className="border border-gray-200 rounded-lg p-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-600 font-semibold">
                  {day}
                </span>
                <span className="text-sm text-gray-600 font-semibold">
                  ({dayItems.reduce((sum, item) => sum + item.quantity, 0)} platillos)
                </span>
              </div>
              <div className="space-y-1">
                {sortedItems.map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <div className="flex-1 min-w-0">
                      <span className="text-gray-900">
                       <span className="font-semibold"> {item.meal_type} </span>  - {item.recipe_name.length > 8 ? item.recipe_name.substring(0, 25) + '...' : item.recipe_name} - <span className="font-semibold"> {item.meal_plan_name}</span>
                      </span>
                      {/* Show restriction alert if there are conflicting ingredients */}
                      {item.conflicting_ingredient_names && item.conflicting_ingredient_names.length > 0 && (
                        <div className="mt-1 flex items-center space-x-1">
                          <AlertTriangle className="w-3 h-3 text-red-600 flex-shrink-0" />
                          <span className="text-xs text-red-600 font-medium">
                            Restricciones: {item.conflicting_ingredient_names.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="font-bold text-gray-900 ml-2 bg-gray-100 rounded">
                      {item.quantity}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Delivery Instructions */}
      {labelData.delivery_instructions && (
        <div className="p-2">
          <div className="border border-yellow-300 rounded-lg bg-yellow-50 p-2" >
            <span className="font-semibold text-gray-900">Instrucciones de entrega:</span>
            <p className="text-gray-800">
              {labelData.delivery_instructions.length > 20 ? labelData.delivery_instructions.substring(0, 100) + '...' : labelData.delivery_instructions}
            </p>
          </div>
        </div>
      )}

      {/* Order Notes */}
      {labelData.order_notes && (
        <div className="p-2">
          <div className="border border-yellow-300 rounded-lg bg-yellow-50 p-2" >
            <span className="font-semibold text-gray-900">Notas del pedido:</span>
            <p className="text-gray-800">
              {labelData.order_notes.length > 20 ? labelData.order_notes.substring(0, 100) + '...' : labelData.order_notes}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryLabel;