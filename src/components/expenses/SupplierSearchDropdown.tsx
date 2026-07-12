import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Building, X, Mail, Phone } from 'lucide-react';
import { Supplier } from '../../types/supplier';
import { supplierService } from '../../services/supplierService';

interface SupplierSearchDropdownProps {
  selectedSupplier: Supplier | null;
  onSupplierSelect: (supplier: Supplier | null) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const SupplierSearchDropdown: React.FC<SupplierSearchDropdownProps> = ({
  selectedSupplier,
  onSupplierSelect,
  error,
  disabled = false,
  required = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  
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

  // Load all suppliers once
  const loadAllSuppliers = async () => {
    if (loading || hasLoaded) return;

    try {
      setLoading(true);
      const results = await supplierService.getSuppliers();
      // Only show active suppliers
      const activeSuppliers = results.filter(supplier => supplier.is_active);
      setAllSuppliers(activeSuppliers);
      setSuppliers(activeSuppliers);
      setHasLoaded(true);
    } catch (err) {
      console.error('Error loading suppliers:', err);
      setAllSuppliers([]);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter suppliers based on search term
  const filterSuppliers = (term: string) => {
    if (!term.trim()) {
      setSuppliers(allSuppliers);
      return;
    }

    const filtered = allSuppliers.filter(supplier =>
      supplier.supplier_name.toLowerCase().includes(term.toLowerCase()) ||
      supplier.contact_person.toLowerCase().includes(term.toLowerCase()) ||
      supplier.email.toLowerCase().includes(term.toLowerCase()) ||
      supplier.supplier_id.toLowerCase().includes(term.toLowerCase())
    );
    setSuppliers(filtered);
  };

  // Handle input changes with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Open dropdown if not already open
    if (!isOpen) {
      setIsOpen(true);
      loadAllSuppliers();
    }

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced filtering
    searchTimeoutRef.current = setTimeout(() => {
      filterSuppliers(value);
    }, 200);
  };

  // Handle dropdown toggle
  const handleDropdownClick = () => {
    if (disabled) return;
    
    if (!isOpen) {
      setIsOpen(true);
      loadAllSuppliers();
    }
  };

  // Handle supplier selection
  const handleSupplierSelect = (supplier: Supplier) => {
    onSupplierSelect(supplier);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Handle clear selection
  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSupplierSelect(null);
    setSearchTerm('');
    setIsOpen(false);
  };

  // Get display value for input
  const getDisplayValue = () => {
    if (selectedSupplier && !isOpen) {
      return selectedSupplier.supplier_name;
    }
    return searchTerm;
  };

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Proveedor {required && <span className="text-red-500">*</span>}
      </label>
      
      {/* Input Field */}
      <div className="relative">
        <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none z-10" />
        
        <input
          type="text"
          value={getDisplayValue()}
          onChange={handleInputChange}
          onClick={handleDropdownClick}
          placeholder={disabled ? 'Selección deshabilitada' : 'Buscar y seleccionar proveedor...'}
          className={`w-full pl-10 pr-20 py-3 border rounded-xl outline-none transition-all ${
            error ? 'border-red-500 focus:ring-2 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
          disabled={disabled}
          autoComplete="off"
        />
        
        {/* Clear Button */}
        {selectedSupplier && !disabled && (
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
                <span className="text-sm text-gray-600">Cargando proveedores...</span>
              </div>
            </div>
          ) : suppliers.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-600">
                {searchTerm ? 'No se encontraron proveedores' : 'No hay proveedores disponibles'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {suppliers.map((supplier) => (
                <button
                  key={supplier.id}
                  type="button"
                  onClick={() => handleSupplierSelect(supplier)}
                  className="w-full p-3 text-left hover:bg-gray-50 transition-colors focus:bg-gray-50 focus:outline-none"
                >
                  <div className="flex items-start space-x-3">
                    <div className="bg-primary-100 p-2 rounded-lg flex-shrink-0">
                      <Building className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-medium text-gray-900 truncate">
                          {supplier.supplier_name}
                        </h4>
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full flex-shrink-0">
                          {supplier.supplier_id}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {supplier.contact_person && (
                          <p className="text-sm text-gray-600 truncate">
                            Contacto: {supplier.contact_person}
                          </p>
                        )}
                        {supplier.email && (
                          <div className="flex items-center text-xs text-gray-500">
                            <Mail className="w-3 h-3 mr-1" />
                            <span className="truncate">{supplier.email}</span>
                          </div>
                        )}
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

export default SupplierSearchDropdown;