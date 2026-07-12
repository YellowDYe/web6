import React from 'react';
import { Check, TrendingUp, TrendingDown } from 'lucide-react';

interface DifferenceIndicatorProps {
  systemValue: number;
  imssValue: number;
  format?: 'currency' | 'number' | 'days';
  threshold?: number;
}

const DifferenceIndicator: React.FC<DifferenceIndicatorProps> = ({
  systemValue,
  imssValue,
  format = 'currency',
  threshold = 0.01,
}) => {
  const diff = parseFloat((imssValue - systemValue).toFixed(2));
  const isOk = Math.abs(diff) <= threshold;

  const formatValue = (val: number) => {
    if (format === 'currency') {
      return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val);
    }
    if (format === 'days') return `${val} dias`;
    return val.toFixed(2);
  };

  if (isOk) {
    return (
      <span className="inline-flex items-center space-x-1 text-green-600">
        <Check className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">OK</span>
      </span>
    );
  }

  if (diff > 0) {
    return (
      <span className="inline-flex items-center space-x-1 text-amber-600">
        <TrendingUp className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">+{formatValue(diff)}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center space-x-1 text-red-600">
      <TrendingDown className="w-3.5 h-3.5" />
      <span className="text-xs font-medium">{formatValue(diff)}</span>
    </span>
  );
};

export default DifferenceIndicator;
