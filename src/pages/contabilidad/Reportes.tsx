import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChartBar as BarChart2, Calendar, Loader as Loader2, TrendingUp, TrendingDown } from 'lucide-react';
import FinancialChart from '../../components/dashboard/FinancialChart';
import MonthlyTaxReport from '../../components/dashboard/MonthlyTaxReport';
import ExpensesByCategoryChart, { TimePeriod } from '../../components/dashboard/ExpensesByCategoryChart';
import ExpensesBySupplierChart from '../../components/dashboard/ExpensesBySupplierChart';
import MovementsReport from '../../components/dashboard/MovementsReport';
import WeeklyDishesChart from '../../components/dashboard/WeeklyDishesChart';
import DateRangePicker from '../../components/dashboard/DateRangePicker';
import FacturasReport from '../../components/dashboard/FacturasReport';
import { financialService, MonthlyFinancialData, MonthlyTaxData, ExpenseByCategoryData, ExpenseBySupplierData, MovementData } from '../../services/financialService';
import { kitchenAnalyticsService, WeeklyDishesData } from '../../services/kitchenAnalyticsService';
import ExcelReportDownload from '../../components/dashboard/ExcelReportDownload';
import BankAccountMonthlySummary from '../../components/dashboard/BankAccountMonthlySummary';

const Reportes: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const [monthlyData, setMonthlyData] = useState<MonthlyFinancialData[]>([]);
  const [monthlyTaxData, setMonthlyTaxData] = useState<MonthlyTaxData[]>([]);
  const [currentMonthTaxTotals, setCurrentMonthTaxTotals] = useState({
    ivaCobrado: 0,
    ivaPagado: 0,
    isr: 0
  });

  const [financialStats, setFinancialStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    netBalance: 0,
    profitMargin: 0
  });

  const [previousPeriodStats, setPreviousPeriodStats] = useState({
    totalIncome: 0,
    totalExpenses: 0
  });

  const [error, setError] = useState<string | null>(null);

  const [expensesByCategory, setExpensesByCategory] = useState<ExpenseByCategoryData[]>([]);
  const [expensesChartPeriod, setExpensesChartPeriod] = useState<TimePeriod>('current_month');
  const [totalExpensesByCategory, setTotalExpensesByCategory] = useState(0);

  const [expensesBySupplier, setExpensesBySupplier] = useState<ExpenseBySupplierData[]>([]);
  const [supplierChartPeriod, setSupplierChartPeriod] = useState<TimePeriod>('current_month');
  const [totalExpensesBySupplier, setTotalExpensesBySupplier] = useState(0);

  const [incomeComparisonPeriod, setIncomeComparisonPeriod] = useState<TimePeriod>('current_month');
  const [expensesComparisonPeriod, setExpensesComparisonPeriod] = useState<TimePeriod>('current_month');

  const [taxReportPeriod, setTaxReportPeriod] = useState<TimePeriod>('current_month');
  const [filteredTaxTotals, setFilteredTaxTotals] = useState({
    ivaCobrado: 0,
    ivaPagado: 0,
    isr: 0
  });

  const [movementsReportPeriod, setMovementsReportPeriod] = useState<TimePeriod>('current_month');
  const [movementsData, setMovementsData] = useState<MovementData[]>([]);

  const [weeklyDishesData, setWeeklyDishesData] = useState<WeeklyDishesData[]>([]);
  const [weeklyDishesLoading, setWeeklyDishesLoading] = useState(true);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeFilterType, setActiveFilterType] = useState<'income' | 'expenses' | 'expensesChart' | 'supplierChart' | 'tax' | 'movements' | 'cfdi' | null>(null);

  const [cfdiReportPeriod, setCfdiReportPeriod] = useState<TimePeriod>('current_month');
  const [customCfdiDateRange, setCustomCfdiDateRange] = useState<{ startDate: Date | null; endDate: Date | null }>({ startDate: null, endDate: null });

  const [customDateRanges, setCustomDateRanges] = useState<{
    income: { startDate: Date | null; endDate: Date | null };
    expenses: { startDate: Date | null; endDate: Date | null };
    expensesChart: { startDate: Date | null; endDate: Date | null };
    supplierChart: { startDate: Date | null; endDate: Date | null };
    tax: { startDate: Date | null; endDate: Date | null };
    movements: { startDate: Date | null; endDate: Date | null };
    cfdi: { startDate: Date | null; endDate: Date | null };
  }>({
    income: { startDate: null, endDate: null },
    expenses: { startDate: null, endDate: null },
    expensesChart: { startDate: null, endDate: null },
    supplierChart: { startDate: null, endDate: null },
    tax: { startDate: null, endDate: null },
    movements: { startDate: null, endDate: null },
    cfdi: { startDate: null, endDate: null }
  });

  useEffect(() => {
    loadReportData();
    loadWeeklyDishesData();
  }, []);

  useEffect(() => {
    loadIncomeComparison();
  }, [incomeComparisonPeriod]);

  useEffect(() => {
    loadExpensesComparison();
  }, [expensesComparisonPeriod]);

  useEffect(() => {
    loadExpensesByCategory();
  }, [expensesChartPeriod]);

  useEffect(() => {
    loadExpensesBySupplier();
  }, [supplierChartPeriod]);

  useEffect(() => {
    loadTaxTotals();
  }, [taxReportPeriod]);

  useEffect(() => {
    loadMovementsData();
  }, [movementsReportPeriod]);

  const loadReportData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [monthly, stats, taxData, taxTotals] = await Promise.all([
        financialService.getMonthlyFinancialData(),
        financialService.getFinancialStats(),
        financialService.getMonthlyTaxData(),
        financialService.getCurrentMonthTaxTotals()
      ]);

      setMonthlyData(monthly);
      setFinancialStats(stats);
      setMonthlyTaxData(taxData);
      setCurrentMonthTaxTotals(taxTotals);

      if (monthly.length >= 2) {
        const currentPeriod = monthly[monthly.length - 1];
        const previousPeriod = monthly[monthly.length - 2];
        setPreviousPeriodStats({
          totalIncome: previousPeriod.totalIncome,
          totalExpenses: previousPeriod.totalExpenses
        });
      }
    } catch (err) {
      console.error('Error loading report data:', err);
      setError('Error al cargar los datos de reportes');
    } finally {
      setLoading(false);
    }
  };

  const loadExpensesByCategory = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(expensesChartPeriod, 'expensesChart');
      const data = await financialService.getExpensesByCategory(startDate, endDate);
      setExpensesByCategory(data);

      const total = data.reduce((sum, cat) => sum + cat.totalAmount, 0);
      setTotalExpensesByCategory(total);
    } catch (err) {
      console.error('Error loading expenses by category:', err);
    }
  };

  const loadExpensesBySupplier = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(supplierChartPeriod, 'supplierChart');
      const data = await financialService.getExpensesBySupplier(startDate, endDate);
      setExpensesBySupplier(data);

      const total = data.reduce((sum, sup) => sum + sup.totalAmount, 0);
      setTotalExpensesBySupplier(total);
    } catch (err) {
      console.error('Error loading expenses by supplier:', err);
    }
  };

  const loadTaxTotals = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(taxReportPeriod, 'tax');
      const totals = await financialService.getTaxTotalsByDateRange(startDate, endDate);
      setFilteredTaxTotals(totals);
    } catch (err) {
      console.error('Error loading tax totals:', err);
    }
  };

  const getDateRangeForPeriod = (
    period: TimePeriod,
    filterType?: 'income' | 'expenses' | 'expensesChart' | 'supplierChart' | 'tax' | 'movements'
  ): { startDate?: Date; endDate?: Date } => {
    if (period === 'custom' && filterType) {
      const customRange = customDateRanges[filterType];
      if (customRange.startDate && customRange.endDate) {
        return {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        };
      }
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (period) {
      case 'last_7_days': {
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - 6);
        return { startDate, endDate: today };
      }
      case 'last_week': {
        const currentDay = today.getDay();
        const diff = currentDay === 0 ? 6 : currentDay - 1;
        const lastMonday = new Date(today);
        lastMonday.setDate(today.getDate() - diff - 7);
        const lastSunday = new Date(lastMonday);
        lastSunday.setDate(lastMonday.getDate() + 6);
        return { startDate: lastMonday, endDate: lastSunday };
      }
      case 'previous_week': {
        const currentDay = today.getDay();
        const diff = currentDay === 0 ? 6 : currentDay - 1;
        const previousMonday = new Date(today);
        previousMonday.setDate(today.getDate() - diff - 14);
        const previousSunday = new Date(previousMonday);
        previousSunday.setDate(previousMonday.getDate() + 6);
        return { startDate: previousMonday, endDate: previousSunday };
      }
      case 'last_14_days': {
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - 13);
        return { startDate, endDate: today };
      }
      case 'current_month': {
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return {
          startDate: new Date(now.getFullYear(), now.getMonth(), 1),
          endDate
        };
      }
      case 'prior_month': {
        const firstDayPriorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastDayPriorMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        return {
          startDate: firstDayPriorMonth,
          endDate: lastDayPriorMonth
        };
      }
      case 'last_3_months': {
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return {
          startDate: new Date(now.getFullYear(), now.getMonth() - 2, 1),
          endDate
        };
      }
      case 'last_6_months': {
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return {
          startDate: new Date(now.getFullYear(), now.getMonth() - 5, 1),
          endDate
        };
      }
      case 'last_12_months': {
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return {
          startDate: new Date(now.getFullYear(), now.getMonth() - 11, 1),
          endDate
        };
      }
      case 'all_time':
        return {};
      case 'custom':
        return {};
      default: {
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return {
          startDate: new Date(now.getFullYear(), now.getMonth(), 1),
          endDate
        };
      }
    }
  };

  const getExpensesPeriodLabel = () => {
    const now = new Date();
    const { startDate, endDate } = getDateRangeForPeriod(expensesChartPeriod, 'expensesChart');

    switch (expensesChartPeriod) {
      case 'last_7_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 7 días';
      case 'last_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Última semana';
      case 'previous_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Semana anterior';
      case 'last_14_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 14 días';
      case 'current_month':
        return now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      case 'prior_month': {
        const priorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return priorMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      }
      case 'last_3_months':
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        return `${threeMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_6_months':
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return `${sixMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_12_months':
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        return `${twelveMonthsAgo.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'all_time':
        return 'Todos los períodos';
      case 'custom':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Rango personalizado';
      default:
        return '';
    }
  };

  const getSupplierPeriodLabel = () => {
    const now = new Date();
    const { startDate, endDate } = getDateRangeForPeriod(supplierChartPeriod, 'supplierChart');

    switch (supplierChartPeriod) {
      case 'last_7_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 7 días';
      case 'last_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Última semana';
      case 'previous_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Semana anterior';
      case 'last_14_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 14 días';
      case 'current_month':
        return now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      case 'prior_month': {
        const priorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return priorMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      }
      case 'last_3_months':
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        return `${threeMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_6_months':
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return `${sixMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_12_months':
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        return `${twelveMonthsAgo.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'all_time':
        return 'Todos los períodos';
      case 'custom':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Rango personalizado';
      default:
        return '';
    }
  };

  const loadIncomeComparison = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(incomeComparisonPeriod, 'income');
      const [currentStats, previousStats] = await Promise.all([
        financialService.getFinancialStatsByDateRange(startDate, endDate),
        financialService.getPreviousPeriodStats(startDate, endDate)
      ]);

      setFinancialStats(prevStats => ({
        ...prevStats,
        totalIncome: currentStats.totalIncome
      }));

      setPreviousPeriodStats(prevStats => ({
        ...prevStats,
        totalIncome: previousStats.totalIncome
      }));
    } catch (err) {
      console.error('Error loading income comparison:', err);
    }
  };

  const loadExpensesComparison = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(expensesComparisonPeriod, 'expenses');
      const [currentStats, previousStats] = await Promise.all([
        financialService.getFinancialStatsByDateRange(startDate, endDate),
        financialService.getPreviousPeriodStats(startDate, endDate)
      ]);

      setFinancialStats(prevStats => ({
        ...prevStats,
        totalExpenses: currentStats.totalExpenses
      }));

      setPreviousPeriodStats(prevStats => ({
        ...prevStats,
        totalExpenses: previousStats.totalExpenses
      }));
    } catch (err) {
      console.error('Error loading expenses comparison:', err);
    }
  };

  const handleExpensesChartPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('expensesChart');
      setShowDatePicker(true);
    } else {
      setExpensesChartPeriod(period);
    }
  };

  const handleSupplierChartPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('supplierChart');
      setShowDatePicker(true);
    } else {
      setSupplierChartPeriod(period);
    }
  };

  const handleTaxPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('tax');
      setShowDatePicker(true);
    } else {
      setTaxReportPeriod(period);
    }
  };

  const loadMovementsData = async () => {
    try {
      const { startDate, endDate } = getDateRangeForPeriod(movementsReportPeriod, 'movements');
      const data = await financialService.getMovementsByDateRange(startDate, endDate);
      setMovementsData(data);
    } catch (err) {
      console.error('Error loading movements data:', err);
    }
  };

  const handleMovementsPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('movements');
      setShowDatePicker(true);
    } else {
      setMovementsReportPeriod(period);
    }
  };

  const loadWeeklyDishesData = async () => {
    try {
      setWeeklyDishesLoading(true);
      const data = await kitchenAnalyticsService.getWeeklyDishesReport();
      setWeeklyDishesData(data);
    } catch (err) {
      console.error('Error loading weekly dishes data:', err);
    } finally {
      setWeeklyDishesLoading(false);
    }
  };

  const handleIncomePeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('income');
      setShowDatePicker(true);
    } else {
      setIncomeComparisonPeriod(period);
    }
  };

  const handleExpensesPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('expenses');
      setShowDatePicker(true);
    } else {
      setExpensesComparisonPeriod(period);
    }
  };

  const handleCfdiPeriodChange = (period: TimePeriod) => {
    if (period === 'custom') {
      setActiveFilterType('cfdi');
      setShowDatePicker(true);
    } else {
      setCfdiReportPeriod(period);
    }
  };

  const handleCustomDateChange = (startDate: Date | null, endDate: Date | null) => {
    if (!activeFilterType || !startDate || !endDate) return;

    setCustomDateRanges(prev => ({
      ...prev,
      [activeFilterType]: { startDate, endDate }
    }));

    switch (activeFilterType) {
      case 'income':
        setIncomeComparisonPeriod('custom' as TimePeriod);
        break;
      case 'expenses':
        setExpensesComparisonPeriod('custom' as TimePeriod);
        break;
      case 'expensesChart':
        setExpensesChartPeriod('custom' as TimePeriod);
        break;
      case 'supplierChart':
        setSupplierChartPeriod('custom' as TimePeriod);
        break;
      case 'tax':
        setTaxReportPeriod('custom' as TimePeriod);
        break;
      case 'movements':
        setMovementsReportPeriod('custom' as TimePeriod);
        break;
      case 'cfdi':
        setCfdiReportPeriod('custom' as TimePeriod);
        setCustomCfdiDateRange({ startDate, endDate });
        break;
    }
  };

  const getTaxPeriodLabel = () => {
    return getPeriodLabel(taxReportPeriod);
  };

  const getPeriodLabel = (
    period: TimePeriod,
    filterType?: 'income' | 'expenses' | 'expensesChart' | 'tax' | 'movements'
  ) => {
    const now = new Date();
    const { startDate, endDate } = getDateRangeForPeriod(period, filterType);

    switch (period) {
      case 'last_7_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 7 días';
      case 'last_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Última semana';
      case 'previous_week':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Semana anterior';
      case 'last_14_days':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Últimos 14 días';
      case 'current_month':
        return now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      case 'prior_month': {
        const priorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return priorMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      }
      case 'last_3_months':
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        return `${threeMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_6_months':
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return `${sixMonthsAgo.toLocaleDateString('es-ES', { month: 'short' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'last_12_months':
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        return `${twelveMonthsAgo.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })} - ${now.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}`;
      case 'all_time':
        return 'Todos los períodos';
      case 'custom':
        if (startDate && endDate) {
          return `${startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        }
        return 'Rango personalizado';
      default:
        return '';
    }
  };

  const calculatePeriodComparison = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const incomeTrend = calculatePeriodComparison(financialStats.totalIncome, previousPeriodStats.totalIncome);
  const expensesTrend = calculatePeriodComparison(financialStats.totalExpenses, previousPeriodStats.totalExpenses);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-6 sm:mb-8">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
          <div className="flex items-start space-x-2 sm:space-x-4 mb-4">
            <button
              onClick={() => navigate('/contabilidad')}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 flex-shrink-0 mt-1"
              aria-label="Volver a Contabilidad"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="bg-accent-100 p-2 sm:p-3 rounded-xl flex-shrink-0 mt-1">
              <BarChart2 className="w-6 h-6 sm:w-8 sm:h-8 text-accent-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-gray-900 font-poppins">
                Reportes Financieros
              </h1>
              <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base lg:text-lg">
                Análisis detallado y visualización de datos financieros
              </p>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Excel Report Download */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <ExcelReportDownload />
      </div>

      {/* Bank Account Monthly Summaries */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <BankAccountMonthlySummary
            bankAccountId="BA1"
            bankAccountName="Santander"
            accentColor="red"
          />
          <BankAccountMonthlySummary
            bankAccountId="BA2"
            bankAccountName="Mercado Pago"
            accentColor="yellow"
          />
        </div>
      </div>

      {/* Period Comparison Summary */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* Income Comparison */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
            <div className="flex flex-col mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className="bg-success-100 p-1.5 sm:p-2 rounded-lg">
                    <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-success-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">Comparación de Ingresos</h3>
                  </div>
                </div>
                {incomeTrend !== 0 && (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap flex-shrink-0 ml-2 ${
                    incomeTrend > 0
                      ? 'text-success-700 bg-success-100'
                      : 'text-red-700 bg-red-100'
                  }`}>
                    {incomeTrend > 0 ? '+' : ''}{incomeTrend.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-xs text-gray-600 flex items-center">
                  <Calendar className="w-3 h-3 mr-1 flex-shrink-0" />
                  <span className="truncate">{getPeriodLabel(incomeComparisonPeriod, 'income')}</span>
                </p>
                <select
                  value={incomeComparisonPeriod}
                  onChange={(e) => handleIncomePeriodChange(e.target.value as TimePeriod)}
                  className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-success-500 focus:border-success-500 transition-colors"
                >
                  <option value="last_7_days">Últimos 7 días</option>
                  <option value="last_week">Última semana</option>
                  <option value="previous_week">Semana anterior</option>
                  <option value="last_14_days">Últimos 14 días</option>
                  <option value="current_month">Mes actual</option>
                  <option value="prior_month">Mes anterior</option>
                  <option value="last_3_months">Últimos 3 meses</option>
                  <option value="last_6_months">Últimos 6 meses</option>
                  <option value="last_12_months">Últimos 12 meses</option>
                  <option value="all_time">Todo el tiempo</option>
                  <option value="custom">Rango personalizado...</option>
                </select>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600 mb-1">Período Actual</p>
                <p className="text-2xl font-bold text-success-600 font-poppins">
                  {formatCurrency(financialStats.totalIncome)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Período Anterior</p>
                <p className="text-lg font-semibold text-gray-700">
                  {formatCurrency(previousPeriodStats.totalIncome)}
                </p>
              </div>
            </div>
          </div>

          {/* Expenses Comparison */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
            <div className="flex flex-col mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className="bg-red-100 p-1.5 sm:p-2 rounded-lg">
                    <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">Comparación de Gastos</h3>
                  </div>
                </div>
                {expensesTrend !== 0 && (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap flex-shrink-0 ml-2 ${
                    expensesTrend > 0
                      ? 'text-red-700 bg-red-100'
                      : 'text-success-700 bg-success-100'
                  }`}>
                    {expensesTrend > 0 ? '+' : ''}{expensesTrend.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-xs text-gray-600 flex items-center">
                  <Calendar className="w-3 h-3 mr-1 flex-shrink-0" />
                  <span className="truncate">{getPeriodLabel(expensesComparisonPeriod, 'expenses')}</span>
                </p>
                <select
                  value={expensesComparisonPeriod}
                  onChange={(e) => handleExpensesPeriodChange(e.target.value as TimePeriod)}
                  className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors"
                >
                  <option value="last_7_days">Últimos 7 días</option>
                  <option value="last_week">Última semana</option>
                  <option value="previous_week">Semana anterior</option>
                  <option value="last_14_days">Últimos 14 días</option>
                  <option value="current_month">Mes actual</option>
                  <option value="prior_month">Mes anterior</option>
                  <option value="last_3_months">Últimos 3 meses</option>
                  <option value="last_6_months">Últimos 6 meses</option>
                  <option value="last_12_months">Últimos 12 meses</option>
                  <option value="all_time">Todo el tiempo</option>
                  <option value="custom">Rango personalizado...</option>
                </select>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600 mb-1">Período Actual</p>
                <p className="text-2xl font-bold text-red-600 font-poppins">
                  {formatCurrency(financialStats.totalExpenses)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Período Anterior</p>
                <p className="text-lg font-semibold text-gray-700">
                  {formatCurrency(previousPeriodStats.totalExpenses)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Comparison Chart */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <FinancialChart
          data={monthlyData}
          loading={loading}
          totalIncome={financialStats.totalIncome}
          totalExpenses={financialStats.totalExpenses}
        />
      </div>

      {/* Tax Report */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <MonthlyTaxReport
          data={monthlyTaxData}
          loading={loading}
          currentMonthTotals={filteredTaxTotals}
          periodLabel={getTaxPeriodLabel()}
          onPeriodChange={handleTaxPeriodChange}
          selectedPeriod={taxReportPeriod}
        />
      </div>

      {/* Expenses by Category Chart */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <ExpensesByCategoryChart
          data={expensesByCategory}
          loading={loading}
          totalExpenses={totalExpensesByCategory}
          periodLabel={getExpensesPeriodLabel()}
          onPeriodChange={handleExpensesChartPeriodChange}
          selectedPeriod={expensesChartPeriod}
        />
      </div>

      {/* Expenses by Supplier Chart */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <ExpensesBySupplierChart
          data={expensesBySupplier}
          loading={loading}
          totalExpenses={totalExpensesBySupplier}
          periodLabel={getSupplierPeriodLabel()}
          onPeriodChange={handleSupplierChartPeriodChange}
          selectedPeriod={supplierChartPeriod}
        />
      </div>

      {/* Movements Report */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <MovementsReport
          data={movementsData}
          loading={loading}
          periodLabel={getPeriodLabel(movementsReportPeriod, 'movements')}
          onPeriodChange={handleMovementsPeriodChange}
          selectedPeriod={movementsReportPeriod}
        />
      </div>

      {/* Facturas CFDI 4.0 Report */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <FacturasReport
          selectedPeriod={cfdiReportPeriod}
          onPeriodChange={handleCfdiPeriodChange}
          customStartDate={customCfdiDateRange.startDate}
          customEndDate={customCfdiDateRange.endDate}
          onShowDatePicker={() => {
            setActiveFilterType('cfdi');
            setShowDatePicker(true);
          }}
        />
      </div>

      {/* Weekly Dishes Chart */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <WeeklyDishesChart
          data={weeklyDishesData}
          loading={weeklyDishesLoading}
          totalDishes={weeklyDishesData.reduce((sum, week) => sum + week.total_dishes, 0)}
        />
      </div>

      {/* Date Range Picker Modal */}
      {showDatePicker && activeFilterType && (
        <DateRangePicker
          startDate={customDateRanges[activeFilterType].startDate}
          endDate={customDateRanges[activeFilterType].endDate}
          onDateChange={handleCustomDateChange}
          onClose={() => {
            setShowDatePicker(false);
            setActiveFilterType(null);
          }}
        />
      )}
    </div>
  );
};

export default Reportes;
