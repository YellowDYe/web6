import React, { useState } from 'react';
import { Calendar, X } from 'lucide-react';

interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onDateChange: (startDate: Date | null, endDate: Date | null) => void;
  onClose: () => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate,
  endDate,
  onDateChange,
  onClose
}) => {
  const [localStartDate, setLocalStartDate] = useState<string>(
    startDate ? formatDateForInput(startDate) : ''
  );
  const [localEndDate, setLocalEndDate] = useState<string>(
    endDate ? formatDateForInput(endDate) : ''
  );
  const [error, setError] = useState<string>('');

  function formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDateForDisplay(date: Date): string {
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  const handleApply = () => {
    setError('');

    if (!localStartDate || !localEndDate) {
      setError('Debes seleccionar ambas fechas');
      return;
    }

    const start = new Date(localStartDate + 'T00:00:00');
    const end = new Date(localEndDate + 'T23:59:59');

    if (start > end) {
      setError('La fecha inicial debe ser anterior a la fecha final');
      return;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (start > today || end > today) {
      setError('No puedes seleccionar fechas futuras');
      return;
    }

    onDateChange(start, end);
    onClose();
  };

  const handleClear = () => {
    setLocalStartDate('');
    setLocalEndDate('');
    setError('');
  };

  const handlePriorMonth = () => {
    const now = new Date();
    const firstDayPriorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayPriorMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    setLocalStartDate(formatDateForInput(firstDayPriorMonth));
    setLocalEndDate(formatDateForInput(lastDayPriorMonth));
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Seleccionar Rango de Fechas
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <button
            onClick={handlePriorMonth}
            className="w-full px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
          >
            Usar Mes Anterior
          </button>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Inicial
              </label>
              <input
                type="date"
                value={localStartDate}
                onChange={(e) => {
                  setLocalStartDate(e.target.value);
                  setError('');
                }}
                max={formatDateForInput(new Date())}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              {localStartDate && (
                <p className="mt-1 text-xs text-gray-500">
                  {formatDateForDisplay(new Date(localStartDate + 'T00:00:00'))}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Final
              </label>
              <input
                type="date"
                value={localEndDate}
                onChange={(e) => {
                  setLocalEndDate(e.target.value);
                  setError('');
                }}
                max={formatDateForInput(new Date())}
                min={localStartDate || undefined}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              {localEndDate && (
                <p className="mt-1 text-xs text-gray-500">
                  {formatDateForDisplay(new Date(localEndDate + 'T23:59:59'))}
                </p>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end space-x-3 p-4 sm:p-6 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={handleClear}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          >
            Limpiar
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
};

export default DateRangePicker;
