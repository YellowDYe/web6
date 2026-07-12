import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Loader2,
  AlertCircle,
  ShoppingCart,
  Calendar,
} from 'lucide-react';
import { WeekOption } from '../../types/kitchenOrder';
import { useLocation } from 'react-router-dom';
import { WeekGroceryData, GroceryItem } from '../../types/groceryList';
import { groceryListService } from '../../services/groceryListService';
import WeekSelector from '../../components/kitchenOrders/WeekSelector';
import GroceryListTable from '../../components/groceryList/GroceryListTable';
import GroceryListSummary from '../../components/groceryList/GroceryListSummary';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';

type SortField = 'ingredient_name' | 'total_quantity' | 'ingredient_cost' | 'total_cost' | 'category_name' | 'supplier_name';
type SortDirection = 'asc' | 'desc' | null;

const ListaCompras: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedWeek, setSelectedWeek] = useState<WeekOption | null>(null);
  const [groceryData, setGroceryData] = useState<WeekGroceryData | null>(null);
  const [filteredItems, setFilteredItems] = useState<GroceryItem[]>([]);
  const [sortedItems, setSortedItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField>('ingredient_name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Check if returning from print preview with a selected week
  useEffect(() => {
    const state = location.state as any;
    if (state?.returnFromPrint && state?.selectedWeekId) {
      // Load the week that was selected when user went to print
      loadWeekById(state.selectedWeekId);
      // Clear the state to prevent re-triggering
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, navigate, location.pathname]);

  // Helper function to load a week by ID and set it as selected
  const loadWeekById = async (weekId: string) => {
    try {
      const weeks = await groceryListService.getWeeks();
      const week = weeks.find(w => w.id === weekId);
      if (week) {
        setSelectedWeek(week);
      }
    } catch (err) {
      console.error('Error loading week by ID:', err);
    }
  };

  // Load grocery data when week is selected
  useEffect(() => {
    if (selectedWeek) {
      loadGroceryData(selectedWeek.id);
    } else {
      setGroceryData(null);
      setFilteredItems([]);
      setSortedItems([]);
    }
  }, [selectedWeek]);

  // Filter and sort items based on search term and sort criteria
  useEffect(() => {
    if (!groceryData) {
      setFilteredItems([]);
      setSortedItems([]);
      return;
    }

    let filtered: GroceryItem[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = groceryData.grocery_items;
    } else {
      filtered = groceryData.grocery_items.filter(item =>
        item.ingredient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.category_name && item.category_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.supplier_name && item.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    setFilteredItems(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortItems(sorted, sortField, sortDirection);
    }
    
    setSortedItems(sorted);
    // Reset to first page when search changes
    setCurrentPage(1);
  }, [groceryData, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortItems = (
    itemsToSort: GroceryItem[], 
    field: SortField, 
    direction: SortDirection
  ): GroceryItem[] => {
    if (!direction) return itemsToSort;

    return [...itemsToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'total_quantity':
        case 'ingredient_cost':
        case 'total_cost':
          // Numeric comparison
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
          break;
        case 'ingredient_name':
        case 'category_name':
        case 'supplier_name':
        default:
          // String comparison (case-insensitive)
          aValue = (aValue || '').toLowerCase();
          bValue = (bValue || '').toLowerCase();
          break;
      }

      // Compare values
      let comparison = 0;
      if (aValue > bValue) {
        comparison = 1;
      } else if (aValue < bValue) {
        comparison = -1;
      }

      // Apply sort direction
      return direction === 'desc' ? comparison * -1 : comparison;
    });
  };

  const loadGroceryData = async (weekId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await groceryListService.getGroceryListForWeek(weekId);
      setGroceryData(data);
    } catch (err) {
      console.error('Error loading grocery list:', err);
      setError('Error al cargar la lista de compras');
      setGroceryData(null);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedItems.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = sortedItems.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    setSortField(field);
    setSortDirection(direction);
    setCurrentPage(1);
  };

  const handleWeekSelect = (week: WeekOption | null) => {
    setSelectedWeek(week);
  };

  const handleRefresh = async () => {
    if (selectedWeek) {
      try {
        setRefreshing(true);
        await loadGroceryData(selectedWeek.id);
      } catch (err) {
        console.error('Error refreshing data:', err);
      } finally {
        setRefreshing(false);
      }
    }
  };

  const handleBackClick = () => {
    navigate('/cocina');
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Operaciones de Cocina"
              title="Volver a Operaciones de Cocina"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                  Lista de Compras
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Ingredientes necesarios para todas las recetas de la semana
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
              {/* Week Selector */}
              <div className="flex-1">
                <WeekSelector
                  selectedWeek={selectedWeek}
                  onWeekSelect={handleWeekSelect}
                  disabled={loading || refreshing}
                />
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-3 lg:px-4 py-3 rounded-xl flex items-center space-x-2 mx-1 lg:mx-0">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm lg:text-base">{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando lista de compras...</span>
            </div>
          )}

          {/* No Week Selected State */}
          {!selectedWeek && !loading && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Selecciona una Semana
              </h3>
              <p className="text-gray-600">
                Elige una semana para generar la lista de compras de ingredientes
              </p>
            </div>
          )}

          {/* Grocery List Content */}
          {groceryData && !loading && (
            <>
              {/* Summary Cards */}
              <GroceryListSummary 
                summary={groceryData.summary}
                selectedWeekName={selectedWeek?.week_name}
              />

              {/* Search and Filter Controls */}
              <div className="mb-8 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                  <div className="w-full sm:w-80">
                    <SearchFilter
                      searchTerm={searchTerm}
                      onSearchChange={handleSearchChange}
                      placeholder="Buscar por ingrediente, categoría o proveedor..."
                      loading={loading}
                    />
                  </div>
                </div>
              </div>

              {/* Grocery List Table */}
              <GroceryListTable
                groceryItems={currentItems}
                selectedWeekId={selectedWeek?.id}
                selectedWeekName={selectedWeek?.week_name}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Items State */}
              {groceryData.grocery_items.length === 0 && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center mt-8">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShoppingCart className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay ingredientes para esta semana
                  </h3>
                  <p className="text-gray-600">
                    No se encontraron ingredientes en las recetas de la semana seleccionada
                  </p>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                    onPageChange={handlePageChange}
                    onItemsPerPageChange={handleItemsPerPageChange}
                    loading={loading}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListaCompras;