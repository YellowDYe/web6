import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, ChartBar as BarChart3 } from 'lucide-react';
import { BankAccountMovementSummary } from '../../types/bankAccountMovement';

interface MovementSummaryCardsProps {
  summary: BankAccountMovementSummary;
  currentBalance: number;
}

const MovementSummaryCards: React.FC<MovementSummaryCardsProps> = ({
  summary,
  currentBalance
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getBalanceColor = (balance: number) => {
    if (balance > 0) return 'text-success-600';
    if (balance < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Current Balance */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="bg-primary-100 p-2 rounded-lg">
            <DollarSign className="w-5 h-5 text-primary-600" />
          </div>
        </div>
        <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
          Saldo Actual
        </h3>
        <p className={`text-2xl font-bold font-poppins ${getBalanceColor(currentBalance)}`}>
          {formatCurrency(currentBalance)}
        </p>
      </div>

      {/* Total Income */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="bg-success-100 p-2 rounded-lg">
            <TrendingUp className="w-5 h-5 text-success-600" />
          </div>
        </div>
        <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
          Total Ingresos
        </h3>
        <p className="text-2xl font-bold text-success-600 font-poppins">
          {formatCurrency(summary.total_income)}
        </p>
      </div>

      {/* Total Expenses */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="bg-red-100 p-2 rounded-lg">
            <TrendingDown className="w-5 h-5 text-red-600" />
          </div>
        </div>
        <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
          Total Gastos
        </h3>
        <p className="text-2xl font-bold text-red-600 font-poppins">
          {formatCurrency(summary.total_expenses)}
        </p>
      </div>

      {/* Net Movement */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="bg-secondary-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-secondary-600" />
          </div>
        </div>
        <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
          Movimiento Neto
        </h3>
        <p className={`text-2xl font-bold font-poppins ${getBalanceColor(summary.net_balance)}`}>
          {formatCurrency(summary.net_balance)}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {summary.movement_count} movimiento{summary.movement_count !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
};

export default MovementSummaryCards;