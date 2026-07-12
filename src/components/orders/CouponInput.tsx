import React, { useState } from 'react';
import { Tag, Check, X, Loader2, AlertCircle } from 'lucide-react';
import { Coupon } from '../../types/coupon';

interface CouponInputProps {
  onApplyCoupon: (code: string) => Promise<void>;
  onRemoveCoupon: () => void;
  appliedCoupon: Coupon | null;
  couponDiscountAmount: number;
  orderTotal: number;
  disabled?: boolean;
  validating?: boolean;
  error?: string | null;
}

const CouponInput: React.FC<CouponInputProps> = ({
  onApplyCoupon,
  onRemoveCoupon,
  appliedCoupon,
  couponDiscountAmount,
  orderTotal,
  disabled = false,
  validating = false,
  error = null
}) => {
  const [couponCode, setCouponCode] = useState<string>('');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value}%`;
  };

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (code) {
      await onApplyCoupon(code);
      // Only clear if successful (no error after apply)
    }
  };

  const handleRemoveCoupon = () => {
    onRemoveCoupon();
    setCouponCode('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    setCouponCode(value);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApplyCoupon();
    }
  };

  return (
    <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
      {/* Applied Coupon Display */}
      {appliedCoupon && couponDiscountAmount > 0 && (
        <div className="mb-3 p-3 bg-purple-100 border border-purple-300 rounded-lg">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <Check className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-medium text-purple-900">
                  Cupón aplicado: {appliedCoupon.code}
                </span>
              </div>
              {appliedCoupon.description && (
                <p className="text-xs text-purple-700 ml-6">
                  {appliedCoupon.description}
                </p>
              )}
              <div className="flex items-center space-x-2 mt-2 ml-6">
                <span className="text-xs text-purple-700">Descuento:</span>
                <span className="text-sm font-semibold text-purple-900">
                  {appliedCoupon.discount_type === 'percentage'
                    ? formatPercentage(appliedCoupon.discount_value)
                    : formatCurrency(appliedCoupon.discount_value)
                  }
                </span>
                <span className="text-xs text-purple-700">→</span>
                <span className="text-sm font-bold text-purple-900">
                  -{formatCurrency(couponDiscountAmount)}
                </span>
              </div>
            </div>
            <button
              onClick={handleRemoveCoupon}
              disabled={disabled}
              className="p-1 text-purple-600 hover:text-purple-800 hover:bg-purple-200 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Quitar cupón"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
            <span className="text-sm text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* Coupon Input - Only show if no coupon is applied */}
      {!appliedCoupon && (
        <>
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={handleInputChange}
                  onKeyPress={handleKeyPress}
                  placeholder="Ingresa el código del cupón"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-sm disabled:bg-gray-100 disabled:cursor-not-allowed uppercase"
                  disabled={disabled || validating}
                  maxLength={50}
                />
              </div>
            </div>

            <button
              onClick={handleApplyCoupon}
              disabled={disabled || validating || !couponCode.trim()}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] justify-center"
            >
              {validating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validando...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Aplicar</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-purple-700 mt-2">
            Los cupones se aplican después del IVA y costo de envío
          </p>
        </>
      )}
    </div>
  );
};

export default CouponInput;
