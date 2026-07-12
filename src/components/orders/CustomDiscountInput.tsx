import React, { useState } from 'react';
import { Percent, Plus, X } from 'lucide-react';

interface CustomDiscountInputProps {
  onApplyDiscount: (amount: number) => void;
  disabled?: boolean;
  currentDiscount: number;
}

const CustomDiscountInput: React.FC<CustomDiscountInputProps> = ({
  onApplyDiscount,
  disabled = false,
  currentDiscount
}) => {
  const [discountValue, setDiscountValue] = useState<string>('');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const handleApplyDiscount = () => {
    const amount = parseFloat(discountValue) || 0;
    if (amount >= 0) {
      onApplyDiscount(amount);
      setDiscountValue('');
    }
  };

  const handleClearDiscount = () => {
    onApplyDiscount(0);
    setDiscountValue('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow positive numbers and decimals
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setDiscountValue(value);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApplyDiscount();
    }
  };

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
      <div className="flex items-center space-x-2 mb-3">
        {/*  <Percent className="w-4 h-4 text-yellow-600" /> 
        <h4 className="text-sm font-medium text-yellow-800">
          Descuento Personalizado
        </h4>*/}
      </div>

      {/* Current Discount Display */}
      {currentDiscount > 0 && (
        <div className="mb-3 p-2 bg-yellow-100 border border-yellow-300 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-yellow-800">
              Descuento aplicado:
            </span>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-yellow-900">
                -{formatCurrency(currentDiscount)}
              </span>
              <button
                onClick={handleClearDiscount}
                disabled={disabled}
                className="p-1 text-yellow-600 hover:text-yellow-800 hover:bg-yellow-200 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Quitar descuento"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discount Input */}
      <div className="flex items-center space-x-3">
        <div className="flex-1">
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
              $
            </span>
            <input
              type="text"
              value={discountValue}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder="0.00"
              className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
              disabled={disabled}
            />
          </div>
        </div>
        
        <button
          onClick={handleApplyDiscount}
          disabled={disabled || !discountValue || parseFloat(discountValue) <= 0}
          className="flex items-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-3 h-3" />
          <span>Aplicar</span>
        </button>
      </div>

      <p className="text-xs text-yellow-700 mt-2">
        Ingresa un monto en pesos mexicanos para aplicar un descuento personalizado
      </p>
    </div>
  );
};

export default CustomDiscountInput;