import React, { useState, useEffect } from 'react';
import { Calendar, X, AlertCircle, Loader2, Info } from 'lucide-react';
import { WeekWithDetails } from '../../types/week';
import { weekService } from '../../services/weekService';

interface WeekDatePickerProps {
  selectedWeek: WeekWithDetails | null;
  onWeekSelect: (week: WeekWithDetails | null) => void;
  excludeWeeks?: string[];
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const WeekDatePicker: React.FC<WeekDatePickerProps> = ({
  selectedWeek,
  onWeekSelect,
  excludeWeeks = [],
  error,
  disabled = false,
  required = false
}) => {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [weekDetails, setWeekDetails] = useState<WeekWithDetails | null>(null);
  const [dateError, setDateError] = useState<string>('');
  const [availableDates, setAvailableDates] = useState<string[]>([]);

  // Load available dates on mount
  useEffect(() => {
    loadAvailableDates();
  }, [excludeWeeks]);

  // Set selected date when selectedWeek prop changes
  useEffect(() => {
    if (selectedWeek && selectedWeek.week_date) {
      setSelectedDate(selectedWeek.week_date);
      setWeekDetails(selectedWeek);
    } else {
      setSelectedDate('');
      setWeekDetails(null);
    }
  }, [selectedWeek]);

  const loadAvailableDates = async () => {
    try {
      const dates = await weekService.getAvailableWeekDates(excludeWeeks);
      setAvailableDates(dates);
    } catch (err) {
      console.error('Error loading available dates:', err);
    }
  };

  const handleDateChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value;
    setSelectedDate(date);
    setDateError('');
    setWeekDetails(null);

    if (!date) {
      onWeekSelect(null);
      return;
    }

    // Check if date is available
    if (availableDates.length > 0 && !availableDates.includes(date)) {
      setDateError('No hay una semana asignada a esta fecha');
      onWeekSelect(null);
      return;
    }

    try {
      setLoading(true);
      const week = await weekService.getWeekByDate(date);

      if (!week) {
        setDateError('No se encontró una semana para esta fecha');
        onWeekSelect(null);
        return;
      }

      // Check if week is in excluded list
      if (excludeWeeks.includes(week.week_id)) {
        setDateError('Esta semana ya fue seleccionada');
        onWeekSelect(null);
        return;
      }

      setWeekDetails(week);
      onWeekSelect(week);
    } catch (err) {
      console.error('Error fetching week by date:', err);
      setDateError('Error al buscar la semana');
      onWeekSelect(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSelection = () => {
    setSelectedDate('');
    setWeekDetails(null);
    setDateError('');
    onWeekSelect(null);
  };

  // Get min and max dates from available dates
  const getMinDate = () => {
    if (availableDates.length === 0) return undefined;
    return availableDates[0];
  };

  const getMaxDate = () => {
    if (availableDates.length === 0) return undefined;
    return availableDates[availableDates.length - 1];
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Seleccionar Semana por Fecha {required && '*'}
      </label>

      <div className="space-y-3">
        {/* Date Input */}
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none z-10" />

          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            min={getMinDate()}
            max={getMaxDate()}
            placeholder={disabled ? 'Selección deshabilitada' : 'Selecciona la fecha de la semana'}
            className={`w-full pl-10 pr-12 py-3 border rounded-xl outline-none transition-all ${
              error || dateError ? 'border-red-500 focus:ring-2 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
            } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
            disabled={disabled || loading}
          />

          {/* Clear Button */}
          {selectedDate && !disabled && !loading && (
            <button
              type="button"
              onClick={handleClearSelection}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors z-10"
              title="Limpiar selección"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 z-10">
              <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
            </div>
          )}
        </div>

        {/* Help Text */}
        {!weekDetails && !dateError && !error && (
          <div className="flex items-start space-x-2 p-3 bg-blue-50 rounded-lg">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              Selecciona la fecha correspondiente a la semana que deseas agregar al pedido
            </p>
          </div>
        )}

        {/* Week Details Display */}
        {weekDetails && !loading && (
          <div className="p-4 bg-success-50 border border-success-200 rounded-xl">
            <div className="flex items-start space-x-3">
              <div className="bg-success-100 p-2 rounded-lg flex-shrink-0">
                <Calendar className="w-4 h-4 text-success-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <h4 className="font-medium text-gray-900">
                    {weekDetails.week_name}
                  </h4>
                  <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full flex-shrink-0">
                    {weekDetails.week_id}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  Menú: {weekDetails.menu_name || 'Sin menú asignado'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Messages */}
        {(error || dateError) && (
          <div className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600">{error || dateError}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeekDatePicker;
