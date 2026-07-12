import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { DeliveryZone, CreateDeliveryZoneData } from '../../types/deliveryZone';
import { deliveryZoneService } from '../../services/deliveryZoneService';
import ZoneForm from '../../components/deliveryZones/ZoneForm';
import DeleteConfirmDialog from '../../components/deliveryZones/DeleteConfirmDialog';
import ZoneList from '../../components/deliveryZones/ZoneList';
import Pagination from '../../components/ingredientCategories/Pagination';
import SearchFilter from '../../components/ingredientCategories/SearchFilter';

type SortField = 'delivery_zone_id' | 'postal_code' | 'neighborhood' | 'created_at';
type SortDirection = 'asc' | 'desc' | null;

const ZonasEntrega: React.FC = () => {
  const navigate = useNavigate();
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [filteredZones, setFilteredZones] = useState<DeliveryZone[]>([]);
  const [sortedZones, setSortedZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [zoneToDelete, setZoneToDelete] = useState<DeliveryZone | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Sort state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Load zones on component mount
  useEffect(() => {
    loadZones();
  }, []);

  // Filter and sort zones based on search term and sort criteria
  useEffect(() => {
    try {
      let filtered: DeliveryZone[];

      // Apply search filter
      if (!searchTerm.trim()) {
        filtered = zones;
      } else {
        const searchLower = searchTerm.toLowerCase();
        filtered = zones.filter(zone => {
          // Add null/undefined safety checks for all properties
          const postalCode = zone?.postal_code?.toLowerCase() || '';
          const neighborhood = zone?.neighborhood?.toLowerCase() || '';
          const zoneId = zone?.delivery_zone_id?.toLowerCase() || '';

          return (
            postalCode.includes(searchLower) ||
            neighborhood.includes(searchLower) ||
            zoneId.includes(searchLower)
          );
        });
      }

      setFilteredZones(filtered);

      // Apply sorting
      let sorted = [...filtered];
      if (sortField && sortDirection) {
        sorted = sortZones(sorted, sortField, sortDirection);
      }

      setSortedZones(sorted);
      // Reset to first page when search changes
      setCurrentPage(1);
    } catch (err) {
      console.error('Error filtering zones:', err);
      // Fallback to showing all zones if filtering fails
      setFilteredZones(zones);
      setSortedZones(zones);
    }
  }, [zones, searchTerm, sortField, sortDirection]);

  // Sorting function that handles different data types
  const sortZones = (
    zonesToSort: DeliveryZone[],
    field: SortField,
    direction: SortDirection
  ): DeliveryZone[] => {
    if (!direction) return zonesToSort;

    return [...zonesToSort].sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];

      // Handle different data types
      switch (field) {
        case 'created_at':
          // Date comparison with null safety
          aValue = aValue ? new Date(aValue).getTime() : 0;
          bValue = bValue ? new Date(bValue).getTime() : 0;
          break;
        case 'delivery_zone_id':
          // Numeric comparison for IDs (extract number from DZ1, DZ2, etc.)
          const aNum = parseInt((aValue || '').replace('DZ', '')) || 0;
          const bNum = parseInt((bValue || '').replace('DZ', '')) || 0;
          aValue = aNum;
          bValue = bNum;
          break;
        case 'postal_code':
        case 'neighborhood':
        default:
          // String comparison (case-insensitive) with null safety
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

  const loadZones = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await deliveryZoneService.getZones();
      setZones(data);
    } catch (err) {
      setError('Error al cargar las zonas de entrega');
      console.error('Error loading delivery zones:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalItems = sortedZones.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentZones = sortedZones.slice(startIndex, endIndex);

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
    navigate('/envios');
  };

  const handleAddZone = () => {
    setEditingZone(null);
    setIsFormOpen(true);
  };

  const handleEditZone = (zone: DeliveryZone) => {
    setEditingZone(zone);
    setIsFormOpen(true);
  };

  const handleDeleteZone = (zone: DeliveryZone) => {
    setZoneToDelete(zone);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: CreateDeliveryZoneData) => {
    try {
      setOperationLoading(true);
      
      if (editingZone) {
        // Update existing zone
        await deliveryZoneService.updateZone(editingZone.id, formData);
      } else {
        // Create new zone
        await deliveryZoneService.createZone(formData);
      }
      
      await loadZones(); // Refresh the list
      setIsFormOpen(false);
      setEditingZone(null);
    } catch (err) {
      console.error('Error saving delivery zone:', err);
      setError('Error al guardar la zona de entrega');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!zoneToDelete) return;

    try {
      setOperationLoading(true);
      await deliveryZoneService.deleteZone(zoneToDelete.id);
      await loadZones(); // Refresh the list
      setIsDeleteDialogOpen(false);
      setZoneToDelete(null);
    } catch (err) {
      console.error('Error deleting delivery zone:', err);
      setError('Error al eliminar la zona de entrega');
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
              aria-label="Volver a Control de Envíos"
              title="Volver a Control de Envíos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                Gestión de Zonas de Entrega
              </h1>
            </div>
          </div>
          <p className="text-gray-600">
            Define y gestiona zonas geográficas de cobertura para entregas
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
                onClick={handleAddZone}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>Agregar Zona de Entrega</span>
              </button>
              
              <div className="w-full sm:w-80">
                <SearchFilter
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  placeholder="Buscar por código postal, colonia o ID..."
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
                    {totalItems !== zones.length && ` de ${zones.length} zonas`}
                    {searchTerm && (
                      <span className="ml-1">
                        para "<span className="font-medium">{searchTerm}</span>"
                      </span>
                    )}
                  </>
                ) : (
                  `Total: ${totalItems} zona${totalItems !== 1 ? 's' : ''} de entrega`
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
              <span className="ml-2 text-gray-600">Cargando zonas de entrega...</span>
            </div>
          ) : (
            <>
              {/* Zone List */}
              <ZoneList
                zones={currentZones}
                onEdit={handleEditZone}
                onDelete={handleDeleteZone}
                loading={loading}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
              />

              {/* No Results State */}
              {zones.length === 0 && !searchTerm && (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <button
                    onClick={handleAddZone}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 mx-auto"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Agregar Primera Zona</span>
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

      {/* Zone Form Modal */}
      <ZoneForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingZone(null);
        }}
        onSubmit={handleFormSubmit}
        editingZone={editingZone}
        loading={operationLoading}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setZoneToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        zone={zoneToDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default ZonasEntrega;