import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { ExpenseConcept, CreateExpenseConceptData } from '../../../types/expenseConcept';
import { expenseConceptService } from '../../../services/expenseConceptService';
import ConceptForm from '../../../components/expenseConcepts/ConceptForm';
import DeleteConfirmDialog from '../../../components/expenseConcepts/DeleteConfirmDialog';
import ConceptList from '../../../components/expenseConcepts/ConceptList';
import Pagination from '../../../components/ingredientCategories/Pagination';
import SearchFilter from '../../../components/ingredientCategories/SearchFilter';

type SortField = 'expense_concept_id' | 'expense_concept_name' | 'expense_concept_description' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const Conceptos: React.FC = () => {
  const navigate = useNavigate();
  const [concepts, setConcepts] = useState<ExpenseConcept[]>([]);
  const [filteredConcepts, setFilteredConcepts] = useState<ExpenseConcept[]>([]);
  const [sortedConcepts, setSortedConcepts] = useState<ExpenseConcept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingConcept, setEditingConcept] = useState<ExpenseConcept | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [conceptToDelete, setConceptToDelete] = useState<ExpenseConcept | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load concepts on component mount
  useEffect(() => {
    loadConcepts();
  }, []);

  // Filter and sort concepts based on search term and sort criteria
  useEffect(() => {
    let filtered: ExpenseConcept[];
    
    // Apply search filter
    if (!searchTerm.trim()) {
      filtered = concepts;
    } else {
      filtered = concepts.filter(concept =>
        concept.expense_concept_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        concept.expense_concept_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        concept.expense_concept_description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredConcepts(filtered);
    
    // Apply sorting
    let sorted = [...filtered];
    if (sortField && sortDirection) {
      sorted = sortConcepts(sorted, sortField, sortDirection);
    }
    
    setSortedConcepts(sorted);
    // Reset to first page when search changes
    setCurrentPage(1);
  }, [concepts, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortConcepts = (
    conceptsToSort: ExpenseConcept[], 
    field: SortField, 
    direction: SortDirection
  ): ExpenseConcept[] => {
    if (!direction) return conceptsToSort;

    return [...conceptsToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'created_at':
          // Date comparison
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
          break;
        case 'expense_concept_id':
          // Numeric comparison for IDs (extract number from EC1, EC2, etc.)
          const aNum = parseInt(aValue.replace('EC', '')) || 0;
          const bNum = parseInt(bValue.replace('EC', '')) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'expense_concept_name':
        case 'expense_concept_description':
        default:
          // String comparison (case-insensitive)
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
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

  const loadConcepts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await expenseConceptService.getConcepts();
      setConcepts(data);
    } catch (err) {
      setError('Error al cargar los conceptos de gastos');
      console.error('Error loading expense concepts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedConcepts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentConcepts = sortedConcepts.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    setSortField(field);
    setSortDirection(direction);
    setCurrentPage(1); // Reset to first page when sorting
  };

  const handleBackClick = () => {
    navigate('/contabilidad/gastos');
  };

  const handleAddConcept = () => {
    setEditingConcept(null);
    setIsFormOpen(true);
  };

  const handleEditConcept = (concept: ExpenseConcept) => {
    setEditingConcept(concept);
    setIsFormOpen(true);
  };

  const handleDeleteConcept = (concept: ExpenseConcept) => {
    setConceptToDelete(concept);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: CreateExpenseConceptData) => {
    try {
      setOperationLoading(true);
      
      if (editingConcept) {
        // Update existing concept
        await expenseConceptService.updateConcept(editingConcept.id, formData);
      } else {
        // Create new concept
        await expenseConceptService.createConcept(formData);
      }
      
      await loadConcepts(); // Refresh the list
      setIsFormOpen(false);
      setEditingConcept(null);
    } catch (err) {
      console.error('Error saving expense concept:', err);
      setError('Error al guardar el concepto');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!conceptToDelete) return;

    try {
      setOperationLoading(true);
      await expenseConceptService.deleteConcept(conceptToDelete.id);
      await loadConcepts(); // Refresh the list
      setIsDeleteDialogOpen(false);
      setConceptToDelete(null);
    } catch (err) {
      console.error('Error deleting expense concept:', err);
      setError('Error al eliminar el concepto');
    } finally {
      setOperationLoading(false);
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-4 sm:mb-8" style={{ margin: '0 2vw' }}>
        <div className="px-2 py-4 sm:px-4 sm:py-6">
          <div className="flex items-center space-x-4 mb-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Gestión de Gastos"
              title="Volver a Gestión de Gastos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                Conceptos de Gastos
              </h1>
            </div>
          </div>
          <p className="text-gray-600">
            Define y gestiona conceptos y categorías de gastos para el negocio
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ margin: '0 2vw' }} className="pb-8 pt-4">
        <div className="w-full">
          {/* Controls Section */}
          <div className="mb-4 sm:mb-8 space-y-3 sm:space-y-4">
            {/* Top Row: Add Button and Search */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <button
                onClick={handleAddConcept}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>Agregar Concepto</span>
              </button>
              
              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por nombre, ID o descripción..."
                  loading={loading}
                />
              </div>
            </div>
            
            {/* Results Summary */}
            {!loading && totalItems > 0 && (
              <div className="text-sm text-gray-600">
                {searchTerm ? (
                  <>
                    Mostrando {totalItems} resultado{totalItems !== 1 ? 's' : ''} 
                    {totalItems !== concepts.length && ` de ${concepts.length} conceptos`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} concepto${totalItems !== 1 ? 's' : ''}`
                )} 
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              <span className="ml-2 text-gray-600">Cargando conceptos...</span>
            </div>
          ) : (
            <>
              {/* Concept List */}
              <ConceptList
                concepts={currentConcepts}
                onEdit={handleEditConcept}
                onDelete={handleDeleteConcept}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {concepts.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <button
                    onClick={handleAddConcept}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Agregar Primer Concepto</span>
                  </button>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  onItemsPerPageChange={handleItemsPerPageChange}
                  loading={loading}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Concept Form Modal */}
      <ConceptForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingConcept(null);
        }}
        onSubmit={handleFormSubmit}
        editingConcept={editingConcept}
        loading={operationLoading}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setConceptToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        concept={conceptToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Conceptos;