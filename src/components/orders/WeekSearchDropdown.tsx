import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Calendar, X } from 'lucide-react';
import { WeekWithDetails } from '../../types/week';
import { weekService } from '../../services/weekService';

interface WeekSearchDropdownProps {
  selectedWeek: WeekWithDetails | null;
  onWeekSelect: (week: WeekWithDetails | null) => void;
  excludeWeeks?: string[]; // Week IDs to exclude from search
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const WeekSearchDropdown: React.FC<WeekSearchDropdownProps> = ({
  selectedWeek,
  onWeekSelect,
  excludeWeeks = [],
  error,
  disabled = false,
  required = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [weeks, setWeeks] = useState<WeekWithDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Handle clicks outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Debounced search function
  const performSearch = async (term: string) => {
    if (loading) return;

    try {
      setLoading(true);
      const results = term.trim() 
        ? await weekService.searchWeeks(term)
        : await weekService.getWeeks();
      
      // Filter out excluded weeks
      const filteredResults = results.filter(week => 
        !excludeWeeks.includes(week.week_id)
      );
      
      setWeeks(filteredResults.slice(0, 20));
      setHasSearched(true);
    } catch (err) {
      console.error('Error searching weeks:', err);
      setWeeks([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Open dropdown if not already open
    if (!isOpen) {
      setIsOpen(true);
    }

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  // Handle dropdown toggle
  const handleDropdownClick = () => {
    if (disabled) return;
    
    setIsOpen(!isOpen);
    
    // Load initial data if opening and haven't searched yet
    if (!isOpen && !hasSearched) {
      performSearch('');
    }
  };

  // Handle week selection
  const handleWeekSelect = (week: WeekWithDetails) => {
    onWeekSelect(week);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Handle clear selection
  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onWeekSelect(null);
    setSearchTerm('');
    setIsOpen(false);
  };

  // Get display value for input
  const getDisplayValue = () => {
    if (selectedWeek && !isOpen) {
      return selectedWeek.week_name;
    }
    return searchTerm;
  };

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Seleccionar Semana {required && '*'}
      </label>
      
      {/* Input Field */}
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none z-10" />
        
        <input
          type="text"
          value={getDisplayValue()}
          onChange={handleInputChange}
          onClick={handleDropdownClick}
          placeholder={disabled ? 'Selección deshabilitada' : 'Buscar y seleccionar semana...'}
          className={`w-full pl-10 pr-20 py-3 border rounded-xl outline-none transition-all ${
            error ? 'border-red-500 focus:ring-2 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
          disabled={disabled}
          autoComplete="off"
        />
        
        {/* Clear Button */}
        {selectedWeek && !disabled && (
          <button
            type="button"
            onClick={handleClearSelection}
            className="absolute right-10 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors z-10"
            title="Limpiar selección"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
        
        {/* Dropdown Arrow */}
        <button
          type="button"
          onClick={handleDropdownClick}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded transition-colors z-10"
          disabled={disabled}
        >
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}

      {/* Dropdown Menu */}
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-80 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center">
              <div className="inline-flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-gray-600">Buscando semanas...</span>
              </div>
            </div>
          ) : weeks.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-600">
                {searchTerm ? 'No se encontraron semanas' : 'No hay semanas disponibles'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {weeks.map((week) => (
                <button
                  key={week.id}
                  type="button"
                  onClick={() => handleWeekSelect(week)}
                  className="w-full p-3 text-left hover:bg-gray-50 transition-colors focus:bg-gray-50 focus:outline-none"
                >
                  <div className="flex items-start space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <Calendar className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-medium text-gray-900 truncate">
                          {week.week_name}
                        </h4>
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full flex-shrink-0">
                          {week.week_id}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 truncate">
                        Menú: {week.menu_name || 'Sin menú asignado'}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WeekSearchDropdown;