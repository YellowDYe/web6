import React, { useState } from 'react';
import { Plus, Calendar, X, AlertCircle, Check, Truck } from 'lucide-react';
import { WeekWithDetails, SelectedWeek } from '../../types/week';
import { DeliveryOption } from '../../types/deliveryOption';
import WeekDatePicker from './WeekDatePicker';
import DeliveryOptionSelector from './DeliveryOptionSelector';

interface WeekManagementSectionProps {
  selectedWeeks: SelectedWeek[];
  activeWeek: SelectedWeek | null;
  selectedDeliveryOption: DeliveryOption | null;
  weekDeliveryDates: Record<string, string>;
  onWeeksChange: (weeks: SelectedWeek[]) => void;
  onWeekSelect: (week: SelectedWeek) => void;
  onDeliveryOptionSelect: (option: DeliveryOption | null) => void;
  onWeekDeliveryDateChange: (weekId: string, date: string) => void;
  errors: Record<string, string>;
  disabled?: boolean;
}

const WeekManagementSection: React.FC<WeekManagementSectionProps> = ({
  selectedWeeks,
  activeWeek,
  selectedDeliveryOption,
  weekDeliveryDates,
  onWeeksChange,
  onWeekSelect,
  onDeliveryOptionSelect,
  onWeekDeliveryDateChange,
  errors,
  disabled = false
}) => {
  const MAX_WEEKS = 4;
  const canAddMoreWeeks = selectedWeeks.length < MAX_WEEKS;

  // Get list of already selected week IDs to exclude from search
  const excludeWeekIds = selectedWeeks.map(sw => sw.week.week_id);

  // Get today's date in YYYY-MM-DD format for min date
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleWeekSelect = (week: WeekWithDetails | null) => {
    if (week && canAddMoreWeeks && !disabled) {
      const newSelectedWeek: SelectedWeek = {
        week: week,
        tempId: `temp_${Date.now()}_${Math.random()}`
      };

      onWeeksChange([...selectedWeeks, newSelectedWeek]);
    }
  };

  const handleRemoveWeek = (tempId: string) => {
    if (!disabled) {
      const updatedWeeks = selectedWeeks.filter(sw => sw.tempId !== tempId);
      
      // Remove delivery date for the removed week
      const removedWeek = selectedWeeks.find(sw => sw.tempId === tempId);
      if (removedWeek) {
        const newWeekDeliveryDates = { ...weekDeliveryDates };
        delete newWeekDeliveryDates[removedWeek.week.week_id];
        // Update parent component with new dates
        Object.entries(newWeekDeliveryDates).forEach(([weekId, date]) => {
          onWeekDeliveryDateChange(weekId, date);
        });
      }
      
      onWeeksChange(updatedWeeks);
      
      // If the removed week was the active week, clear the selection
      if (activeWeek && activeWeek.tempId === tempId) {
        // Find the first remaining week to select, or null if none
        const firstRemainingWeek = updatedWeeks.length > 0 ? updatedWeeks[0] : null;
        onWeekSelect(firstRemainingWeek);
      }
    }
  };

  const handleWeekClick = (week: SelectedWeek) => {
    if (!disabled) {
      onWeekSelect(week);
    }
  };

  const handleDeliveryDateChange = (weekId: string, date: string) => {
    onWeekDeliveryDateChange(weekId, date);
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-secondary-100 p-2 rounded-lg">
            <Calendar className="w-5 h-5 text-secondary-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            Gestión de Semanas
          </h2>
        </div>
        
        {/* Week Counter */}
        <div className="text-sm text-gray-600">
          {selectedWeeks.length} / {MAX_WEEKS} semanas
        </div>
      </div>

      {/* Add Week Form - Always visible when can add more weeks */}
      <div className="mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Week Selection */}
          <div>
            {canAddMoreWeeks ? (
              <WeekDatePicker
                selectedWeek={null}
                onWeekSelect={handleWeekSelect}
                excludeWeeks={excludeWeekIds}
                disabled={disabled}
                required={false}
              />
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seleccionar Semana por Fecha
                </label>
                <p className="text-sm text-gray-600 p-3 bg-gray-50 rounded-xl">
                  Máximo {MAX_WEEKS} semanas por pedido
                </p>
              </div>
            )}
          </div>
          
          {/* Delivery Option Selection */}
          <div>
            <DeliveryOptionSelector
              selectedOption={selectedDeliveryOption}
              onOptionSelect={onDeliveryOptionSelect}
              error={errors.delivery_option}
              disabled={disabled}
              required={true}
            />
          </div>
        </div>
      </div>

      {/* Selected Weeks List */}
      {selectedWeeks.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-900">
            Semanas del Pedido ({selectedWeeks.length})
          </h3>
          
          <p className="text-sm text-gray-600">
            Haz clic en una semana para seleccionarla y planificar su menú
          </p>
          
          {/* Week Cards with Delivery Dates */}
          <div className="space-y-4">
            {selectedWeeks.map((selectedWeek, index) => (
              <div
                key={selectedWeek.tempId}
                className={`border rounded-xl p-4 transition-all duration-200 ${
                  activeWeek?.tempId === selectedWeek.tempId
                    ? 'border-success-500 bg-success-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                onClick={() => !disabled && handleWeekClick(selectedWeek)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${
                      activeWeek?.tempId === selectedWeek.tempId 
                        ? 'bg-primary-500' 
                        : 'bg-primary-100'
                    }`}>
                      <Calendar className={`w-4 h-4 ${
                        activeWeek?.tempId === selectedWeek.tempId ? 'text-white' : 'text-primary-600'
                      }`} />
                    </div>
                    <div>
                      <h4 className={`font-medium ${
                        activeWeek?.tempId === selectedWeek.tempId ? 'text-primary-900' : 'text-gray-900'
                      }`}>
                        {selectedWeek.week.week_name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Menú: {selectedWeek.week.menu_name || 'Sin menú'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Delivery Date, Active indicator and Remove button */}
                  <div className="flex items-center space-x-3">
                    {/* Delivery Date Field - Inline */}
                    <div className="hidden lg:block">
                      <div className="flex items-center space-x-2">
                        <label htmlFor={`delivery_date_${selectedWeek.tempId}`} className="text-sm font-medium text-gray-700">
                          Fecha de Entrega *:
                        </label>
                        <div className="relative">
                          <Truck className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-3 h-3" />
                          <input
                            type="date"
                            id={`delivery_date_${selectedWeek.tempId}`}
                            value={weekDeliveryDates[selectedWeek.week.week_id] || ''}
                            onChange={(e) => handleDeliveryDateChange(selectedWeek.week.week_id, e.target.value)}
                              required
                            className="w-40 pl-7 pr-2 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                            disabled={disabled}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      {errors[`delivery_date_${selectedWeek.week.week_id}`] && (
                        <p className="mt-1 text-xs text-red-600 text-right">
                          {errors[`delivery_date_${selectedWeek.week.week_id}`]}
                        </p>
                      )}
                    </div>

                    {activeWeek?.tempId === selectedWeek.tempId && (
                      <div className="bg-success-500 text-white p-1 rounded-full">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                    
                    {!disabled && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveWeek(selectedWeek.tempId);
                        }}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
                        title="Eliminar semana"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Mobile Delivery Date - Only shown on mobile */}
                <div className="lg:hidden mt-4 pt-4 border-t border-gray-200">
                  <label htmlFor={`delivery_date_mobile_${selectedWeek.tempId}`} className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha de Entrega *
                  </label>
                  <div className="relative">
                    <Truck className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="date"
                      id={`delivery_date_mobile_${selectedWeek.tempId}`}
                      value={weekDeliveryDates[selectedWeek.week.week_id] || ''}
                      onChange={(e) => handleDeliveryDateChange(selectedWeek.week.week_id, e.target.value)}
                      required
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                      disabled={disabled}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  {errors[`delivery_date_${selectedWeek.week.week_id}`] && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors[`delivery_date_${selectedWeek.week.week_id}`]}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Week Details (Optional - can be shown on hover or click) */}
          <div className="text-xs text-gray-500 mt-4">
            Tip: Haz clic en una semana para seleccionarla y planificar su menú. La semana activa se muestra resaltada.
          </div>
        </div>
      )}

      {/* Validation Error */}
      {errors.weeks && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-600">{errors.weeks}</p>
        </div>
      )}
    </div>
  );
};

export default WeekManagementSection;