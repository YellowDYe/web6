import React, { useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { DateFilterOption, DateRange } from '../../types/bankAccountMovement';

interface DateFilterSelectorProps {
  selectedFilter: DateFilterOption;
  customRange: DateRange;
  onFilterChange: (filter: DateFilterOption, range?: DateRange) => void;
  disabled?: boolean;
}

const DateFilterSelector: React.FC<DateFilterSelectorProps> = ({
  selectedFilter,
  customRange,
  onFilterChange,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const filterOptions = [
    { value: 'all' as DateFilterOption, label: 'Todos los movimientos' },
    { value: 'this_week' as DateFilterOption, label: 'Esta semana' },
    { value: 'this_month' as DateFilterOption, label: 'Este mes' },
    { value: 'last_month' as DateFilterOption, label: 'Mes anterior' },
    { value: 'custom' as DateFilterOption, label: 'Rango personalizado' }
  ];

  const getSelectedLabel = () => {
    const option = filterOptions.find(opt => opt.value === selectedFilter);
    return option?.label || 'Seleccionar período';
  };

  const handleOptionSelect = (option: DateFilterOption) => {
    onFilterChange(option);
    setIsOpen(false);

    // Auto-calculate dates for predefined options
    const today = new Date();
    
    switch (option) {
      case 'this_week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        onFilterChange(option, {
          start_date: startOfWeek.toISOString().split('T')[0],
          end_date: endOfWeek.toISOString().split('T')[0]
        });
        break;
        
      case 'this_month':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        onFilterChange(option, {
          start_date: startOfMonth.toISOString().split('T')[0],
          end_date: endOfMonth.toISOString().split('T')[0]
        });
        break;
        
      case 'last_month':
        const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        onFilterChange(option, {
          start_date: startOfLastMonth.toISOString().split('T')[0],
          end_date: endOfLastMonth.toISOString().split('T')[0]
        });
        break;
    }
  };

  const handleCustomRangeChange = (field: 'start_date' | 'end_date', value: string) => {
    const newRange = { ...customRange, [field]: value };
    onFilterChange('custom', newRange);
  };

  return (
    <div className="space-y-4">
      {/* Filter Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Período de Tiempo
        </label>
        <div className="relative">
          <button
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white text-left focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-400"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span className="text-gray-900">{getSelectedLabel()}</span>
              </div>
              <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {/* Dropdown */}
          {isOpen && !disabled && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg">
              <div className="py-2">
                {filterOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleOptionSelect(option.value)}
                    className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedFilter === option.value ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Date Range */}
      {selectedFilter === 'custom' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Inicio
            </label>
            <input
              type="date"
              id="start_date"
              value={customRange.start_date}
              onChange={(e) => handleCustomRangeChange('start_date', e.target.value)}
              disabled={disabled}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label htmlFor="end_date" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Fin
            </label>
            <input
              type="date"
              id="end_date"
              value={customRange.end_date}
              onChange={(e) => handleCustomRangeChange('end_date', e.target.value)}
              disabled={disabled}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DateFilterSelector;