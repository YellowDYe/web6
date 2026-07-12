import React, { useState } from 'react';
import { ChartBar as BarChart3, ChefHat } from 'lucide-react';
import { WeeklyDishesData } from '../../services/kitchenAnalyticsService';

interface WeeklyDishesChartProps {
  data: WeeklyDishesData[];
  loading?: boolean;
  totalDishes: number;
}

const WeeklyDishesChart: React.FC<WeeklyDishesChartProps> = ({
  data,
  loading = false,
  totalDishes
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return null;
  }

  const maxDishes = Math.max(...data.map(d => d.total_dishes), 1);

  const getBarHeight = (count: number) => {
    if (maxDishes === 0) return 1;
    if (count === 0) return 1;
    const percentage = count / maxDishes;
    return Math.max(4, percentage * 100);
  };

  const getBarColor = (count: number) => {
    if (count === 0) return 'bg-gray-200';
    const intensity = count / maxDishes;
    if (intensity >= 0.8) return 'bg-blue-600';
    if (intensity >= 0.6) return 'bg-blue-500';
    if (intensity >= 0.4) return 'bg-blue-400';
    if (intensity >= 0.2) return 'bg-blue-300';
    return 'bg-blue-200';
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatWeekName = (weekName: string) => weekName.substring(0, 7);

  const getHighestWeek = () => {
    if (data.length === 0) return null;
    return data.reduce((max, week) =>
      week.total_dishes > max.total_dishes ? week : max
    );
  };

  const highestWeek = getHighestWeek();
  const hoveredData = hoveredIndex !== null ? data[hoveredIndex] : null;

  if (loading) {
    return (
      <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-blue-100 p-2 rounded-lg">
            <ChefHat className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Platillos Procesados por Semana (Últimas 52 Semanas)
          </h3>
        </div>
        <div className="animate-pulse">
          <div className="flex items-end justify-between space-x-1 h-[200px] mb-4">
            {[...Array(52)].map((_, index) => (
              <div key={index} className="flex-1 flex items-end justify-center h-full">
                <div
                  className="w-full bg-gray-200 rounded-t-lg"
                  style={{ height: `${Math.random() * 80 + 20}px`, maxWidth: '8px' }}
                ></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 sm:mb-8">
        <div className="flex items-center space-x-3 mb-4 lg:mb-0">
          <div className="bg-blue-100 p-2 rounded-lg">
            <ChefHat className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Platillos Procesados por Semana (Últimas 52 Semanas)
          </h3>
        </div>

        <div className="flex items-center space-x-4 sm:space-x-6 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-gray-600">Platillos</span>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between h-[220px] text-xs text-blue-600 pr-2 shrink-0">
          <span>{formatNumber(maxDishes)}</span>
          <span>{formatNumber(Math.round(maxDishes * 0.75))}</span>
          <span>{formatNumber(Math.round(maxDishes * 0.5))}</span>
          <span>{formatNumber(Math.round(maxDishes * 0.25))}</span>
          <span>0</span>
        </div>

        {/* Chart area */}
        <div className="flex-1 min-w-0">
          <div className="relative h-[220px]">
            {/* Gridlines */}
            <div className="absolute inset-0 pointer-events-none">
              {[0, 25, 50, 75, 100].map((percentage) => (
                <div
                  key={percentage}
                  className="absolute w-full border-t border-gray-100"
                  style={{ top: `${percentage}%` }}
                />
              ))}
            </div>

            {/* Bars */}
            <div className="flex items-end h-full gap-[2px]">
              {data.map((weekData, index) => (
                <div
                  key={index}
                  className="flex-1 flex items-end justify-center h-full cursor-pointer"
                  style={{ minWidth: '4px' }}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div
                    className={`w-full rounded-t transition-all duration-150 ${getBarColor(weekData.total_dishes)} ${hoveredIndex === index ? 'opacity-100 ring-1 ring-blue-700' : 'hover:opacity-80'}`}
                    style={{ height: `${getBarHeight(weekData.total_dishes)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            {data.length > 0 && (
              <>
                <span>{formatWeekName(data[0].week_name)}</span>
                <span>Semanas</span>
                <span>{formatWeekName(data[data.length - 1].week_name)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Hover info panel */}
      <div className="mt-3 h-8 flex items-center justify-center text-sm">
        {hoveredData ? (
          <div className="flex items-center space-x-4 bg-gray-50 px-4 py-1.5 rounded-lg border border-gray-200">
            <span className="font-medium text-gray-900">{hoveredData.week_name}</span>
            <span className="text-gray-300">|</span>
            <span className="flex items-center space-x-1 text-blue-600">
              <ChefHat className="w-3.5 h-3.5" />
              <span className="font-semibold">{hoveredData.total_dishes}</span>
              <span className="text-gray-500 font-normal">platillos</span>
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-gray-600">
              <span className="font-semibold">{hoveredData.total_orders}</span> pedidos
            </span>
          </div>
        ) : (
          <p className="text-gray-400 text-xs">Pasa el cursor sobre una barra para ver detalles</p>
        )}
      </div>

      {/* Summary stats */}
      <div className="mt-4 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 lg:gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <ChefHat className="w-3 h-3 text-blue-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Platillos</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {formatNumber(totalDishes)}
            </p>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <BarChart3 className="w-3 h-3 text-blue-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Promedio/Semana</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {data.length > 0 ? Math.round(totalDishes / data.length) : 0}
            </p>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <ChefHat className="w-3 h-3 text-blue-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Semana Pico</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {highestWeek ? highestWeek.total_dishes : 0}
            </p>
            {highestWeek && (
              <p className="text-xs text-gray-500 mt-1">
                {formatWeekName(highestWeek.week_name)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeeklyDishesChart;
