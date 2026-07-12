import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, 
  Loader2,
  AlertCircle,
  Clock,
  Calendar
} from 'lucide-react';
import { WeekOption } from '../../types/kitchenOrder';
import { WeekPrepData, PrepItem } from '../../types/prepList';
import { prepListService } from '../../services/prepListService';
import WeekSelector from '../../components/kitchenOrders/WeekSelector';
import PrepListTable from '../../components/prepList/PrepListTable';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';

type SortField = 'ingredient_name' | 'cooking_step_name' | 'total_quantity' | 'category_name' | 'supplier_name';
type SortDirection = 'asc' | 'desc' | null;

const Prep: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedWeek, setSelectedWeek] = useState<WeekOption | null>(null);
  const [prepData, setPrepData] = useState<WeekPrepData | null>(null);
  const [filteredItems, setFilteredItems] = useState<PrepItem[]>([]);
  const [sortedItems, setSortedItems] = useState<PrepItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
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
      const weeks = await prepListService.getWeeks();
      const week = weeks.find(w => w.id === weekId);
      if (week) {
        setSelectedWeek(week);
      }
    } catch (err) {
      console.error('Error loading week by ID:', err);
    }
  };

  // Load prep data when week is selected
  useEffect(() => {
    if (selectedWeek) {
      loadPrepData(selectedWeek.id);
    } else {
      setPrepData(null);
      setFilteredItems([]);
      setSortedItems([]);
    }
  }, [selectedWeek]);

  // Filter and sort items based on search term and sort criteria
  useEffect(() => {
    if (!prepData) {
      setFilteredItems([]);
      setSortedItems([]);
      return;
    }

    let filtered: PrepItem[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = prepData.prep_items;
    } else {
      filtered = prepData.prep_items.filter(item =>
        item.ingredient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.cooking_step_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.cooking_step_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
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
  }, [prepData, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortItems = (
    itemsToSort: PrepItem[], 
    field: SortField, 
    direction: SortDirection
  ): PrepItem[] => {
    if (!direction) return itemsToSort;

    return [...itemsToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'total_quantity':
          // Numeric comparison
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
          break;
        case 'ingredient_name':
        case 'cooking_step_name':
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

  const loadPrepData = async (weekId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await prepListService.getPrepListForWeek(weekId);
      setPrepData(data);
    } catch (err) {
      console.error('Error loading prep list:', err);
      setError('Error al cargar la lista de preparación');
      setPrepData(null);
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
                  Lista de Preparación (Prep)
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Procesos de preparación por ingrediente para la semana seleccionada
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Controls Section - Simplified to match Lista de Compras */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
              {/* Week Selector */}
              <div className="flex-1">
                <WeekSelector
                  selectedWeek={selectedWeek}
                  onWeekSelect={handleWeekSelect}
                  disabled={loading}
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
              <span className="ml-2 text-gray-600">Cargando lista de preparación...</span>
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
                Elige una semana para generar la lista de preparación de ingredientes
              </p>
            </div>
          )}

          {/* Prep List Content */}
          {prepData && !loading && (
            <>
              {/* Search and Filter Controls */}
              <div className="mb-8 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                  <div className="w-full sm:w-80">
                    <SearchFilter
                      searchTerm={searchTerm}
                      onSearchChange={handleSearchChange}
                      placeholder="Buscar por ingrediente, proceso, categoría..."
                      loading={loading}
                    />
                  </div>
                </div>
                
                {/* Results Summary */}
                {!loading && (
                  <div className="text-sm text-gray-600">
                    {searchTerm ? (
                      <>
                        Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''} 
                        {totalItems !== prepData.prep_items.length && ` de ${prepData.prep_items.length} procesos`}
                        {searchTerm && (
                          <span className="ml-1">
                            para "<span className="font-medium">{searchTerm}</span>"
                          </span>
                        )}
                      </>
                    ) : (
                      `Total: ${totalItems} proceso${totalItems !== 1 ? 's' : ''} de preparación`
                    )}
                  </div>
                )}
              </div>

              {/* Prep List Table */}
              <PrepListTable
                prepItems={currentItems}
                selectedWeekId={selectedWeek?.id}
                selectedWeekName={selectedWeek?.week_name}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Items State */}
              {prepData.prep_items.length === 0 && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center mt-8">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Clock className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No hay procesos de preparación para esta semana
                  </h3>
                  <p className="text-gray-600">
                    No se encontraron procesos de preparación en las recetas de la semana seleccionada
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

export default Prep;