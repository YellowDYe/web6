import React, { useState, useEffect } from 'react';
import { X, Save, Loader as Loader2, User, Mail, MapPin, FileText, Phone, Globe, ChevronDown, ClipboardList } from 'lucide-react';
import { CustomerWithDetails, CreateCustomerData, RestrictionIngredient } from '../../types/customer';
import { customerService } from '../../services/customerService';
import TaxRegimeDropdown from './TaxRegimeDropdown';

interface CustomerFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCustomerData) => Promise<void>;
  editingCustomer?: Customer | null;
  loading?: boolean;
}

// Country codes configuration
const COUNTRY_CODES = [
  { code: '+52', country: 'MX', name: 'México', flag: '🇲🇽' },
  { code: '+1', country: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: '+1', country: 'CA', name: 'Canadá', flag: '🇨🇦' },
  { code: '+34', country: 'ES', name: 'España', flag: '🇪🇸' },
  { code: '+57', country: 'CO', name: 'Colombia', flag: '🇨🇴' },
  { code: '+54', country: 'AR', name: 'Argentina', flag: '🇦🇷' }
];

const CustomerForm: React.FC<CustomerFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingCustomer,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateCustomerData>({
    customer_name: '',
    customer_lastname: '',
    customer_email: '',
    customer_phone: '',
    customer_street: '',
    customer_city: '',
    customer_state: '',
    customer_postal_code: '',
    customer_delivery_instructions: '',
    customer_restrictions: [],
    customer_notes: '',
    special_instructions: '',
    country_code: '+52' // Default to Mexico
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Country codes configuration
  const countryOptions = [
    { code: '+52', country: 'Mexico', flag: 'MX', label: 'MX (+52)' },
    { code: '+1', country: 'United States', flag: 'US', label: 'US (+1)' },
    { code: '+1', country: 'Canada', flag: 'CA', label: 'CA (+1)' },
    { code: '+34', country: 'Spain', flag: 'ES', label: 'ES (+34)' },
    { code: '+57', country: 'Colombia', flag: 'CO', label: 'CO (+57)' },
    { code: '+54', country: 'Argentina', flag: 'AR', label: 'AR (+54)' }
  ];

  // Reset form when modal opens/closes or editing customer changes
  useEffect(() => {
    if (isOpen) {
      if (editingCustomer) {
        setFormData({
          customer_name: editingCustomer.customer_name,
          customer_lastname: editingCustomer.customer_lastname,
          customer_email: editingCustomer.customer_email,
          customer_phone: editingCustomer.customer_phone,
          customer_street: editingCustomer.customer_street,
          customer_city: editingCustomer.customer_city,
          customer_state: editingCustomer.customer_state,
          customer_postal_code: editingCustomer.customer_postal_code,
          customer_delivery_instructions: editingCustomer.customer_delivery_instructions,
          customer_restrictions: editingCustomer.customer_restrictions || [],
          customer_notes: editingCustomer.customer_notes,
          special_instructions: editingCustomer.special_instructions || '',
          country_code: editingCustomer.country_code || '+52'
        });
      } else {
        setFormData({
          customer_name: '',
          customer_lastname: '',
          customer_email: '',
          customer_phone: '',
          customer_street: '',
          customer_city: '',
          customer_state: '',
          customer_postal_code: '',
          customer_delivery_instructions: '',
          customer_restrictions: [],
          customer_notes: '',
          country_code: '+52'
        });
      }
      setErrors({});
    }
  }, [isOpen, editingCustomer]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.customer_name.trim()) {
      newErrors.customer_name = 'El nombre es requerido';
    }

    if (!formData.customer_lastname.trim()) {
      newErrors.customer_lastname = 'El apellido es requerido';
    }

    if (!formData.customer_email.trim()) {
      newErrors.customer_email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customer_email)) {
      newErrors.customer_email = 'El formato del email no es válido';
    }

    if (!formData.customer_phone.trim()) {
      newErrors.customer_phone = 'El teléfono es requerido';
    } else {
      // Basic phone number validation based on country code
      const phoneRegex: { [key: string]: RegExp } = {
        '+52': /^\d{10}$/, // Mexico: 10 digits
        '+1': /^\d{10}$/,  // US/Canada: 10 digits
        '+34': /^\d{9}$/,  // Spain: 9 digits
        '+57': /^\d{10}$/, // Colombia: 10 digits
        '+54': /^\d{10}$/  // Argentina: 10 digits
      };
      const currentPhoneRegex = phoneRegex[formData.country_code] || /^\d+$/; // Fallback to any digits

      if (!currentPhoneRegex.test(formData.customer_phone)) {
        newErrors.customer_phone = 'Formato de teléfono no válido para el país seleccionado';
      }
    }

    if (!formData.customer_street.trim()) {
      newErrors.customer_street = 'La dirección es requerida';
    }

    if (!formData.customer_city.trim()) {
      newErrors.customer_city = 'La ciudad es requerida';
    }

    if (!formData.customer_state.trim()) {
      newErrors.customer_state = 'El estado es requerido';
    }

    if (!formData.customer_postal_code.trim()) {
      newErrors.customer_postal_code = 'El código postal es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Phone number validation based on country code
  const validatePhoneNumber = (phone: string, countryCode: string): { isValid: boolean; error?: string } => {
    const cleanPhone = phone.replace(/\D/g, ''); // Remove non-digits
    
    switch (countryCode) {
      case '+52': // Mexico
        if (cleanPhone.length !== 10) {
          return { isValid: false, error: 'El teléfono debe tener 10 dígitos' };
        }
        break;
      case '+1': // US/Canada
        if (cleanPhone.length !== 10) {
          return { isValid: false, error: 'El teléfono debe tener 10 dígitos' };
        }
        break;
      case '+34': // Spain
        if (cleanPhone.length !== 9) {
          return { isValid: false, error: 'El teléfono debe tener 9 dígitos' };
        }
        break;
      case '+57': // Colombia
        if (cleanPhone.length !== 10) {
          return { isValid: false, error: 'El teléfono debe tener 10 dígitos' };
        }
        break;
      case '+54': // Argentina
        if (cleanPhone.length < 8 || cleanPhone.length > 11) {
          return { isValid: false, error: 'El teléfono debe tener entre 8 y 11 dígitos' };
        }
        break;
      default:
        if (cleanPhone.length < 7 || cleanPhone.length > 15) {
          return { isValid: false, error: 'Formato de teléfono inválido' };
        }
    }
    
    return { isValid: true };
  };

  // Format phone number for display
  const formatPhoneNumber = (phone: string, countryCode: string): string => {
    const cleanPhone = phone.replace(/\D/g, '');
    
    switch (countryCode) {
      case '+52': // Mexico: XXX XXX XXXX
        if (cleanPhone.length === 10) {
          return `${cleanPhone.slice(0, 3)} ${cleanPhone.slice(3, 6)} ${cleanPhone.slice(6)}`;
        }
        break;
      case '+1': // US/Canada: (XXX) XXX-XXXX
        if (cleanPhone.length === 10) {
          return `(${cleanPhone.slice(0, 3)}) ${cleanPhone.slice(3, 6)}-${cleanPhone.slice(6)}`;
        }
        break;
      case '+34': // Spain: XXX XX XX XX
        if (cleanPhone.length === 9) {
          return `${cleanPhone.slice(0, 3)} ${cleanPhone.slice(3, 5)} ${cleanPhone.slice(5, 7)} ${cleanPhone.slice(7)}`;
        }
        break;
      case '+57': // Colombia: XXX XXX XXXX
        if (cleanPhone.length === 10) {
          return `${cleanPhone.slice(0, 3)} ${cleanPhone.slice(3, 6)} ${cleanPhone.slice(6)}`;
        }
        break;
      case '+54': // Argentina: Variable format
        if (cleanPhone.length >= 8) {
          return cleanPhone.replace(/(\d{2})(\d{4})(\d+)/, '$1 $2 $3');
        }
        break;
    }
    
    return phone; // Return original if no specific format
  };

  // Get selected country data
  const getSelectedCountry = () => {
    return COUNTRY_CODES.find(country => country.code === formData.country_code) || COUNTRY_CODES[0];
  };

  // Format phone number for display
  const formatPhoneDisplay = () => {
    if (!formData.customer_phone) return '';
    const selectedCountry = getSelectedCountry();
    return `${selectedCountry.code} ${formData.customer_phone}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              {editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              disabled={loading}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <label htmlFor="customer_name" className="block text-sm font-medium text-gray-700 mb-2">
                Nombre *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  id="customer_name"
                  name="customer_name"
                  value={formData.customer_name}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                    errors.customer_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Nombre del cliente"
                  disabled={loading}
                />
              </div>
              {errors.customer_name && (
                <p className="mt-1 text-sm text-red-600">{errors.customer_name}</p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label htmlFor="customer_lastname" className="block text-sm font-medium text-gray-700 mb-2">
                Apellido *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  id="customer_lastname"
                  name="customer_lastname"
                  value={formData.customer_lastname}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                    errors.customer_lastname ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Apellido del cliente"
                  disabled={loading}
                />
              </div>
              {errors.customer_lastname && (
                <p className="mt-1 text-sm text-red-600">{errors.customer_lastname}</p>
              )}
            </div>
          </div>

          {/* Phone Number with Country Code */}
          <div>
            <label htmlFor="phone_container" className="block text-sm font-medium text-gray-700 mb-2">
              Teléfono *
            </label>
            <div className="flex border border-gray-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500 transition-all">
              {/* Country Code Dropdown */}
              <div className="relative">
                <select
                  name="country_code"
                  value={formData.country_code}
                  onChange={handleChange}
                  className="appearance-none bg-gray-50 border-r border-gray-300 px-3 py-3 pr-8 text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-colors"
                  disabled={loading}
                >
                  {COUNTRY_CODES.map((country) => (
                    <option key={`${country.code}-${country.country}`} value={country.code}>
                      {country.country}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              
              {/* Country Code Display */}
              <div className="flex items-center px-3 bg-gray-50 border-r border-gray-300 text-sm font-medium text-gray-600">
                {getSelectedCountry().code}
              </div>
              
              {/* Phone Input */}
              <input
                type="tel"
                id="customer_phone"
                name="customer_phone"
                value={formData.customer_phone}
                onChange={handleChange}
                className="flex-1 px-3 py-3 focus:outline-none text-gray-900 placeholder-gray-400"
                placeholder="Enter phone"
                disabled={loading}
              />
            </div>
            {errors.customer_phone && (
              <p className="mt-1 text-sm text-red-600">{errors.customer_phone}</p>
            )}
            {/* Phone Format Preview */}
            {formData.customer_phone && (
              <p className="mt-1 text-xs text-gray-500">
                Formato completo: {formatPhoneDisplay()}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="customer_email" className="block text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="email"
                id="customer_email"
                name="customer_email"
                value={formData.customer_email}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.customer_email ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="cliente@email.com"
                disabled={loading}
              />
            </div>
            {errors.customer_email && (
              <p className="mt-1 text-sm text-red-600">{errors.customer_email}</p>
            )}
          </div>

          {/* Address */}
          <div>
            <label htmlFor="customer_street" className="block text-sm font-medium text-gray-700 mb-2">
              Dirección *
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="customer_street"
                name="customer_street"
                value={formData.customer_street}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.customer_street ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Calle y número"
                disabled={loading}
              />
            </div>
            {errors.customer_street && (
              <p className="mt-1 text-sm text-red-600">{errors.customer_street}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* City */}
            <div>
              <label htmlFor="customer_city" className="block text-sm font-medium text-gray-700 mb-2">
                Ciudad *
              </label>
              <input
                type="text"
                id="customer_city"
                name="customer_city"
                value={formData.customer_city}
                onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.customer_city ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Ciudad"
                disabled={loading}
              />
              {errors.customer_city && (
                <p className="mt-1 text-sm text-red-600">{errors.customer_city}</p>
              )}
            </div>

            {/* State */}
            <div>
              <label htmlFor="customer_state" className="block text-sm font-medium text-gray-700 mb-2">
                Estado *
              </label>
              <input
                type="text"
                id="customer_state"
                name="customer_state"
                value={formData.customer_state}
                onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.customer_state ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Estado"
                disabled={loading}
              />
              {errors.customer_state && (
                <p className="mt-1 text-sm text-red-600">{errors.customer_state}</p>
              )}
            </div>

            {/* Postal Code */}
            <div>
              <label htmlFor="customer_postal_code" className="block text-sm font-medium text-gray-700 mb-2">
                Código Postal *
              </label>
              <input
                type="text"
                id="customer_postal_code"
                name="customer_postal_code"
                value={formData.customer_postal_code}
                onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.customer_postal_code ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="CP"
                disabled={loading}
              />
              {errors.customer_postal_code && (
                <p className="mt-1 text-sm text-red-600">{errors.customer_postal_code}</p>
              )}
            </div>
          </div>

          {/* Delivery Instructions */}
          <div>
            <label htmlFor="customer_delivery_instructions" className="block text-sm font-medium text-gray-700 mb-2">
              Instrucciones de Entrega
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <textarea
                id="customer_delivery_instructions"
                name="customer_delivery_instructions"
                value={formData.customer_delivery_instructions}
                onChange={handleChange}
                rows={3}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                placeholder="Instrucciones especiales para la entrega..."
                disabled={loading}
              />
            </div>
          </div>

          {/* Special Instructions (appears in kitchen allergies view) */}
          <div>
            <label htmlFor="special_instructions" className="block text-sm font-medium text-gray-700 mb-2">
              Instrucciones Especiales (Cocina)
            </label>
            <p className="text-xs text-amber-600 mb-2">
              Aparece en la vista de alergias para todos los platillos de este cliente.
            </p>
            <div className="relative">
              <ClipboardList className="absolute left-3 top-3 text-amber-500 w-5 h-5" />
              <textarea
                id="special_instructions"
                name="special_instructions"
                value={formData.special_instructions || ''}
                onChange={handleChange}
                rows={3}
                className="w-full pl-10 pr-4 py-3 border border-amber-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all resize-none bg-amber-50/50"
                placeholder="Ej: Sin sal extra, cortar en trozos pequeños..."
                disabled={loading}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="customer_notes" className="block text-sm font-medium text-gray-700 mb-2">
              Notas Adicionales
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <textarea
                id="customer_notes"
                name="customer_notes"
                value={formData.customer_notes}
                onChange={handleChange}
                rows={3}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                placeholder="Notas adicionales sobre el cliente..."
                disabled={loading}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>{editingCustomer ? 'Actualizar' : 'Crear'} Cliente</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerForm;