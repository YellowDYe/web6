import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, MapPin } from 'lucide-react';
import { DeliveryZone, CreateDeliveryZoneData } from '../../types/deliveryZone';

interface ZoneFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDeliveryZoneData) => Promise<void>;
  editingZone?: DeliveryZone | null;
  loading?: boolean;
}

const ZoneForm: React.FC<ZoneFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingZone,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateDeliveryZoneData>({
    postal_code: '',
    neighborhood: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or editing zone changes
  useEffect(() => {
    if (isOpen) {
      if (editingZone) {
        setFormData({
          postal_code: editingZone.postal_code,
          neighborhood: editingZone.neighborhood
        });
      } else {
        setFormData({
          postal_code: '',
          neighborhood: ''
        });
      }
      setErrors({});
    }
  }, [isOpen, editingZone]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.postal_code.trim()) {
      newErrors.postal_code = 'El código postal es requerido';
    } else if (!/^\d{5}$/.test(formData.postal_code.trim())) {
      newErrors.postal_code = 'El código postal debe tener 5 dígitos';
    }


    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit({
        postal_code: formData.postal_code.trim(),
        neighborhood: formData.neighborhood.trim()
      });
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            {editingZone ? 'Editar Zona de Entrega' : 'Nueva Zona de Entrega'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Postal Code */}
          <div>
            <label htmlFor="postal_code" className="block text-sm font-medium text-gray-700 mb-2">
              Código Postal *
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="postal_code"
                name="postal_code"
                value={formData.postal_code}
                onChange={handleChange}
                maxLength={5}
                pattern="[0-9]{5}"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.postal_code ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="12345"
                disabled={loading}
              />
            </div>
            {errors.postal_code && (
              <p className="mt-1 text-sm text-red-600">{errors.postal_code}</p>
            )}
          </div>

          {/* Neighborhood */}
          <div>
            <label htmlFor="neighborhood" className="block text-sm font-medium text-gray-700 mb-2">
              Colonia
            </label>
            <input
              type="text"
              id="neighborhood"
              name="neighborhood"
              value={formData.neighborhood}
              onChange={handleChange}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.neighborhood ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Roma Norte, Condesa, Polanco"
              disabled={loading}
            />
            {errors.neighborhood && (
              <p className="mt-1 text-sm text-red-600">{errors.neighborhood}</p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {editingZone ? 'Actualizar' : 'Crear'} Zona
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ZoneForm;