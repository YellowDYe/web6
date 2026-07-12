import React, { useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { DateRangeOption, DeliveryDateRange } from '../../types/delivery';

interface DateRangeSelectorProps {
  selectedOption: DateRangeOption;
  selectedDate: string;
  selectedRange: DeliveryDateRange;
  onOptionChange: (option: DateRangeOption) => void;
  onDateChange: (date: string) => void;
  onRangeChange: (range: DeliveryDateRange) => void;
  disabled?: boolean;
}

const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({
  selectedOption,
  selectedDate,
  selectedRange,
  onOptionChange,
  onDateChange,
  onRangeChange,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const options = [
    { value: 'custom' as DateRangeOption, label: 'Fecha específica' },
    { value: 'next_7_days' as DateRangeOption, label: 'Próximos 7 días' },
    { value: 'next_month' as DateRangeOption, label: 'Próximo mes' }
  ];

  const getSelectedLabel = () => {
    const option = options.find(opt => opt.value === selectedOption);
    return option?.label || 'Seleccionar período';
  };

  const handleOptionSelect = (option: DateRangeOption) => {
    onOptionChange(option);
    setIsOpen(false);

    // Auto-calculate dates for predefined options
    const today = new Date();
    
    switch (option) {
      case 'next_7_days':
        const next7Days = new Date(today);
        next7Days.setDate(today.getDate() + 7);
        onRangeChange({
          start_date: today.toISOString().split('T')[0],
          end_date: next7Days.toISOString().split('T')[0]
        });
        break;
        
      case 'next_month':
        const nextMonth = new Date(today);
        nextMonth.setMonth(today.getMonth() + 1);
        onRangeChange({
          start_date: today.toISOString().split('T')[0],
          end_date: nextMonth.toISOString().split('T')[0]
        });
        break;
        
      case 'custom':
        // Keep current date for custom option
        onDateChange(selectedDate || today.toISOString().split('T')[0]);
        break;
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    onDateChange(newDate);
    
    // For custom option, set range to single day
    if (selectedOption === 'custom') {
      onRangeChange({
        start_date: newDate,
        end_date: newDate
      });
    }
  };

  const handleRangeStartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onRangeChange({
      ...selectedRange,
      start_date: e.target.value
    });
  };

  const handleRangeEndChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onRangeChange({
      ...selectedRange,
      end_date: e.target.value
    });
  };

  return (
    <div className="space-y-4">
      {/* Option Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Período de Entrega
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
                {options.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleOptionSelect(option.value)}
                    className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedOption === option.value ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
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

      {/* Date Inputs */}
      {selectedOption === 'custom' && (
        <div>
          <label htmlFor="delivery_date" className="block text-sm font-medium text-gray-700 mb-2">
            Fecha de Entrega
          </label>
          <input
            type="date"
            id="delivery_date"
            value={selectedDate}
            onChange={handleDateChange}
            disabled={disabled}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
      )}

      {/* Date Range Display for Predefined Options */}
      {(selectedOption === 'next_7_days' || selectedOption === 'next_month') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="range_start" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Inicio
            </label>
            <input
              type="date"
              id="range_start"
              value={selectedRange.start_date}
              onChange={handleRangeStartChange}
              disabled={disabled}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label htmlFor="range_end" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Fin
            </label>
            <input
              type="date"
              id="range_end"
              value={selectedRange.end_date}
              onChange={handleRangeEndChange}
              disabled={disabled}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangeSelector;