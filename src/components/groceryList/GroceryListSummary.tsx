import React from 'react';
import { Package, DollarSign, Scale, Tag, Truck, BarChart3 } from 'lucide-react';
import { GroceryListSummary } from '../../types/groceryList';

interface GroceryListSummaryProps {
  summary: GroceryListSummary;
  selectedWeekName?: string;
}

const GroceryListSummaryComponent: React.FC<GroceryListSummaryProps> = ({
  summary,
  selectedWeekName
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatQuantity = (quantity: number) => {
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {/* Total Items */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-primary-100 p-2 rounded-lg">
            <Package className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Total Ingredientes
            </h3>
            <p className="text-2xl font-bold text-gray-900 font-poppins">
              {summary.total_items}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Ingredientes únicos
        </p>
      </div>

      {/* Total Cost */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-green-100 p-2 rounded-lg">
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Costo Total
            </h3>
            <p className="text-2xl font-bold text-gray-900 font-poppins">
              {formatCurrency(summary.total_cost)}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Costo estimado de compra
        </p>
      </div>
    </div>
  );
};

export default GroceryListSummaryComponent;