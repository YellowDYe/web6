import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, CreditCard, X } from 'lucide-react';
import { BankAccount } from '../../types/bankAccount';
import { bankAccountService } from '../../services/bankAccountService';

interface BankAccountSelectorProps {
  selectedAccount: BankAccount | null;
  onAccountSelect: (account: BankAccount | null) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const BankAccountSelector: React.FC<BankAccountSelectorProps> = ({
  selectedAccount,
  onAccountSelect,
  error,
  disabled = false,
  required = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [allAccounts, setAllAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Log when selected account changes
  useEffect(() => {
    console.log('BankAccountSelector - selectedAccount prop changed:', {
      has_account: !!selectedAccount,
      account: selectedAccount ? {
        account_id: selectedAccount.account_id,
        account_name: selectedAccount.account_name
      } : null
    });
  }, [selectedAccount]);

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

  // Load all accounts once
  const loadAllAccounts = async () => {
    if (loading || hasLoaded) return;

    try {
      setLoading(true);
      const results = await bankAccountService.getAccounts();
      setAllAccounts(results);
      setAccounts(results);
      setHasLoaded(true);
    } catch (err) {
      console.error('Error loading bank accounts:', err);
      setAllAccounts([]);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter accounts based on search term
  const filterAccounts = (term: string) => {
    if (!term.trim()) {
      setAccounts(allAccounts);
      return;
    }

    const filtered = allAccounts.filter(account =>
      account.account_name.toLowerCase().includes(term.toLowerCase()) ||
      account.account_id.toLowerCase().includes(term.toLowerCase()) ||
      account.account_description.toLowerCase().includes(term.toLowerCase())
    );
    setAccounts(filtered);
  };

  // Handle input changes with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Open dropdown if not already open
    if (!isOpen) {
      setIsOpen(true);
      loadAllAccounts();
    }

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced filtering
    searchTimeoutRef.current = setTimeout(() => {
      filterAccounts(value);
    }, 200);
  };

  // Handle dropdown toggle
  const handleDropdownClick = () => {
    if (disabled) return;
    
    if (!isOpen) {
      setIsOpen(true);
      loadAllAccounts();
    }
  };

  // Handle account selection
  const handleAccountSelect = (account: BankAccount) => {
    onAccountSelect(account);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Handle clear selection
  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAccountSelect(null);
    setSearchTerm('');
    setIsOpen(false);
  };

  // Get display value for input
  const getDisplayValue = () => {
    if (selectedAccount && !isOpen) {
      console.log('BankAccountSelector displaying selected account:', {
        account_id: selectedAccount.account_id,
        account_name: selectedAccount.account_name
      });
      return selectedAccount.account_name;
    }
    console.log('BankAccountSelector displaying search term:', searchTerm);
    return searchTerm;
  };

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Cuenta Bancaria {required && <span className="text-red-500">*</span>}
      </label>
      
      {/* Input Field */}
      <div className="relative">
        <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none z-10" />
        
        <input
          type="text"
          value={getDisplayValue()}
          onChange={handleInputChange}
          onClick={handleDropdownClick}
          placeholder={disabled ? 'Selección deshabilitada' : 'Buscar y seleccionar cuenta bancaria...'}
          className={`w-full pl-10 pr-20 py-3 border rounded-xl outline-none transition-all ${
            error ? 'border-red-500 focus:ring-2 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
          disabled={disabled}
          autoComplete="off"
        />
        
        {/* Clear Button */}
        {selectedAccount && !disabled && (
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
                <span className="text-sm text-gray-600">Cargando cuentas...</span>
              </div>
            </div>
          ) : accounts.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-gray-600">
                {searchTerm ? 'No se encontraron cuentas' : 'No hay cuentas disponibles'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {accounts.map((account) => {
                const isSelected = selectedAccount?.account_id === account.account_id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => handleAccountSelect(account)}
                    className={`w-full p-3 text-left transition-colors focus:outline-none ${
                      isSelected
                        ? 'bg-primary-50 border-l-4 border-primary-500'
                        : 'hover:bg-gray-50 focus:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${
                        isSelected ? 'bg-primary-200' : 'bg-primary-100'
                      }`}>
                        <CreditCard className={`w-4 h-4 ${
                          isSelected ? 'text-primary-700' : 'text-primary-600'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className={`font-medium truncate ${
                            isSelected ? 'text-primary-900' : 'text-gray-900'
                          }`}>
                            {account.account_name}
                          </h4>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full flex-shrink-0 ${
                            isSelected
                              ? 'text-primary-700 bg-primary-100'
                              : 'text-primary-600 bg-primary-50'
                          }`}>
                            {account.account_id}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 truncate">
                          {account.account_description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BankAccountSelector;