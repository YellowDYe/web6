import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Calendar, X } from 'lucide-react';
import { WeekOption } from '../../types/kitchenOrder';
import { kitchenOrderService } from '../../services/kitchenOrderService';

interface WeekSelectorProps {
  selectedWeek: WeekOption | null;
  onWeekSelect: (week: WeekOption | null) => void;
  error?: string;
  disabled?: boolean;
}

const WeekSelector: React.FC<WeekSelectorProps> = ({
  selectedWeek,
  onWeekSelect,
  error,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [weeks, setWeeks] = useState<WeekOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Search weeks when search term changes
  useEffect(() => {
    if (isOpen) {
      const searchWeeks = async () => {
        try {
          setLoading(true);
          setSearchError(null);
          const results = await kitchenOrderService.searchWeeks(searchTerm);
          setWeeks(results);
        } catch (err) {
          console.error('Error searching weeks:', err);
          setSearchError('Error al buscar semanas');
          setWeeks([]);
        } finally {
          setLoading(false);
        }
      };

      // Debounce search
      const timeoutId = setTimeout(searchWeeks, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [searchTerm, isOpen]);

  const handleInputFocus = () => {
    if (!disabled) {
      setIsOpen(true);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleWeekSelect = (week: WeekOption) => {
    onWeekSelect(week);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onWeekSelect(null);
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Selecciona Semana
      </label>
      
      {/* Input Field */}
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
        <input
          ref={inputRef}
          type="text"
          value={selectedWeek ? selectedWeek.week_name : searchTerm}
          onChange={handleSearchChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Selección deshabilitada' : 'Buscar y seleccionar semana...'}
          disabled={disabled}
          className={`w-full pl-10 pr-10 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
            error ? 'border-red-500' : 'border-gray-300'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:border-gray-400'}`}
        />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
          {selectedWeek && !disabled && (
            <button
              onClick={handleClearSelection}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              title="Limpiar selección"
              aria-label="Limpiar selección de semana"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>

        {/* Error Message */}
        {error && (
          <p className="mt-1 text-sm text-red-600">{error}</p>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-80 overflow-hidden">
          {/* Results */}
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center">
                <div className="inline-flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-gray-600">Buscando semanas...</span>
                </div>
              </div>
            ) : searchError ? (
              <div className="p-4 text-center">
                <p className="text-sm text-red-600">{searchError}</p>
              </div>
            ) : weeks.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-sm text-gray-600">
                  {searchTerm ? 'No se encontraron semanas' : 'No hay semanas disponibles'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {weeks.map((week) => (
                  <button
                    key={week.id}
                    onClick={() => handleWeekSelect(week)}
                    className="w-full p-4 text-left hover:bg-gray-50 transition-colors focus:bg-gray-50 focus:outline-none"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                        <Calendar className="w-4 h-4 text-primary-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">
                          {week.week_name}
                        </h4>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeekSelector;