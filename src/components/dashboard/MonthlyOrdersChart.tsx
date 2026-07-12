import React from 'react';
import { BarChart3, ShoppingCart } from 'lucide-react';
import { MonthlyOrderData } from '../../services/dashboardService';

interface MonthlyOrdersChartProps {
  data: MonthlyOrderData[];
  loading?: boolean;
}

const MonthlyOrdersChart: React.FC<MonthlyOrdersChartProps> = ({
  data,
  loading = false
}) => {
  // Find the maximum value to scale the bars
  const maxOrders = Math.max(...data.map(d => d.orderCount), 1);

  // Calculate bar heights
  const getOrderBarHeight = (count: number) => {
    if (maxOrders === 0) return 2;
    if (count === 0) return 2;
    const percentage = count / maxOrders;
    const chartHeight = 200; // Total chart height
    const calculatedHeight = percentage * chartHeight;
    return Math.max(8, calculatedHeight); // Minimum 8px for visibility
  };

  // Get color based on value intensity - Orders (Blue)
  const getOrderBarColor = (count: number) => {
    if (count === 0) return 'bg-gray-200';

    const intensity = count / maxOrders;
    if (intensity >= 0.8) return 'bg-blue-600';
    if (intensity >= 0.6) return 'bg-blue-500';
    if (intensity >= 0.4) return 'bg-blue-400';
    if (intensity >= 0.2) return 'bg-blue-300';
    return 'bg-blue-200';
  };

  // Format large numbers for Y-axis
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  if (loading) {
    return (
      <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-accent-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-accent-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Pedidos por Mes (Últimos 12 Meses)
          </h3>
        </div>

        <div className="animate-pulse">
          <div className="flex items-end justify-between space-x-3 lg:space-x-4 h-48 sm:h-56 lg:h-64 mb-4">
            {[...Array(12)].map((_, index) => (
              <div key={index} className="flex-1 flex items-end justify-center">
                <div
                  className="w-full bg-gray-200 rounded-t-lg max-w-[24px] lg:max-w-[32px]"
                  style={{ height: `${Math.random() * 80 + 20}px` }}
                ></div>
              </div>
            ))}
          </div>
          <div className="flex justify-between space-x-3 lg:space-x-4">
            {[...Array(12)].map((_, index) => (
              <div key={index} className="flex-1 text-center">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 sm:mb-8">
        <div className="flex items-center space-x-3 mb-4 lg:mb-0">
          <div className="bg-accent-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-accent-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Pedidos por Mes (Últimos 12 Meses)
          </h3>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-4 sm:space-x-6 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-gray-600">Pedidos</span>
          </div>
        </div>
      </div>

      {/* Chart Container */}
      <div className="relative overflow-hidden">
        {/* Y-axis labels (Orders) */}
        <div className="absolute left-0 top-0 h-[200px] flex flex-col justify-between text-xs text-blue-600 pr-2 z-10">
          <span>{formatNumber(maxOrders)}</span>
          <span>{formatNumber(Math.round(maxOrders * 0.75))}</span>
          <span>{formatNumber(Math.round(maxOrders * 0.5))}</span>
          <span>{formatNumber(Math.round(maxOrders * 0.25))}</span>
          <span>0</span>
        </div>

        {/* Chart Area */}
        <div className="ml-8 lg:ml-12 mr-4 lg:mr-6">
          {/* Grid lines */}
          <div className="absolute inset-0 h-[200px] pointer-events-none">
            {[0, 25, 50, 75, 100].map((percentage) => (
              <div
                key={percentage}
                className="absolute w-full border-t border-gray-100"
                style={{
                  top: `${percentage}%`,
                  transform: 'translateY(-0.5px)'
                }}
              />
            ))}
          </div>

          {/* Chart Content */}
          <div className="relative h-[200px] mb-4">
            {/* Bars Container */}
            <div className="flex items-end justify-between space-x-3 lg:space-x-4 h-full">
              {data.map((monthData, index) => {
                const orderBarHeight = getOrderBarHeight(monthData.orderCount);

                return (
                  <div key={index} className="flex-1 flex items-end justify-center group relative max-w-[32px] lg:max-w-[40px]">
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-20 pointer-events-none">
                      <div className="text-center">
                        <div className="font-medium">{monthData.month}</div>
                        <div className="flex items-center space-x-2 mt-1">
                          <ShoppingCart className="w-3 h-3" />
                          <span>{monthData.orderCount} pedidos</span>
                        </div>
                      </div>
                      {/* Tooltip arrow */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                    </div>

                    {/* Orders Bar */}
                    <div className="flex flex-col items-center h-full justify-end w-full">
                      {monthData.orderCount > 0 && (
                        <div className="text-xs font-medium text-blue-700 mb-1 text-center leading-none">
                          {monthData.orderCount}
                        </div>
                      )}
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 hover:opacity-80 cursor-pointer ${getOrderBarColor(monthData.orderCount)}`}
                        style={{
                          height: `${orderBarHeight}px`
                        }}
                        title={`${monthData.orderCount} pedidos`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="flex justify-between space-x-3 lg:space-x-4 mt-2">
            {data.map((monthData, index) => (
              <div key={index} className="flex-1 text-center max-w-[32px] lg:max-w-[40px]">
                <div className="text-xs text-gray-600 font-medium">
                  {monthData.month}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 lg:gap-6">
          {/* Orders Stats */}
          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <ShoppingCart className="w-3 h-3 text-blue-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Pedidos</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {data.reduce((sum, month) => sum + month.orderCount, 0)}
            </p>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <ShoppingCart className="w-3 h-3 text-blue-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Promedio</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {Math.round(data.reduce((sum, month) => sum + month.orderCount, 0) / 12)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonthlyOrdersChart;
