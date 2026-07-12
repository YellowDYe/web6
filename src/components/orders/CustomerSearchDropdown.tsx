import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, User, Mail, MapPin, X } from 'lucide-react';
import { CustomerWithDetails } from '../../types/customer';
import { customerService } from '../../services/customerService';

interface CustomerSearchDropdownProps {
  selectedCustomer: CustomerWithDetails | null;
  onCustomerSelect: (customer: CustomerWithDetails | null) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const CustomerSearchDropdown: React.FC<CustomerSearchDropdownProps> = ({
  selectedCustomer,
  onCustomerSelect,
  error,
  disabled = false,
  required = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState<CustomerWithDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Handle clicks outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Load customers when needed
  const loadCustomers = async (search: string = '') => {
    if (loading) return;
    
    try {
      setLoading(true);
      const results = search.trim() 
        ? await customerService.searchCustomers(search)
        : await customerService.getCustomers();
      setCustomers(results.slice(0, 20));
      setHasLoaded(true);
    } catch (err) {
      console.error('Error loading customers:', err);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    if (!isOpen) {
      setIsOpen(true);
    }
    
    // Debounced search
    const timeoutId = setTimeout(() => {
      loadCustomers(value);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  // Handle dropdown toggle
  const handleDropdownToggle = () => {
    if (disabled) return;
    
    if (!isOpen) {
      setIsOpen(true);
      if (!hasLoaded) {
        loadCustomers();
      }
    } else {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  // Handle customer selection
  const handleCustomerSelect = (customer: CustomerWithDetails) => {
    onCustomerSelect(customer);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Handle clear selection
  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCustomerSelect(null);
    setSearchTerm('');
    setIsOpen(false);
  };

  // Get display value for input
  const getDisplayValue = () => {
    if (selectedCustomer && !isOpen) {
      const customerName = selectedCustomer.full_name || `${selectedCustomer.customer_name} ${selectedCustomer.customer_lastname}`;
      return `${customerName} - ${selectedCustomer.customer_email}`;
    }
    return searchTerm;
  };

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Cliente {required && <span className="text-red-500">*</span>}
      </label>
      
      {/* Main Input Field */}
      <div className="relative">
        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none z-10" />
        
        <input
          ref={inputRef}
          type="text"
          value={getDisplayValue()}
          onChange={handleInputChange}
          onClick={handleDropdownToggle}
          placeholder={disabled ? 'Selección deshabilitada' : 'Buscar cliente por nombre o email...'}
          className={`w-full pl-10 pr-20 py-3 border rounded-xl outline-none transition-all ${
            error ? 'border-red-500 focus:ring-2 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white cursor-text'}`}
          disabled={disabled}
          autoComplete="off"
        />
        
        {/* Clear Button */}
        {selectedCustomer && !disabled && (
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
          onClick={handleDropdownToggle}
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
                <span className="text-sm text-gray-600">Cargando clientes...</span>
              </div>
            </div>
          ) : customers.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-600">
                {searchTerm ? `No se encontraron clientes para "${searchTerm}"` : 'No hay clientes disponibles'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {customers.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => handleCustomerSelect(customer)}
                  className="w-full p-3 text-left hover:bg-gray-50 transition-colors focus:bg-gray-50 focus:outline-none"
                >
                  <div className="flex items-start space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <User className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-medium text-gray-900 truncate">
                          {customer.customer_name} {customer.customer_lastname}
                        </h4>
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full flex-shrink-0">
                          {customer.customer_id}
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 mb-1">
                        <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{customer.customer_email}</span>
                      </div>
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

export default CustomerSearchDropdown;