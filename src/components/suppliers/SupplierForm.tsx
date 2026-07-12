import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, User, Mail, Phone, MapPin, FileText, Building, ChevronDown } from 'lucide-react';
import { Supplier, CreateSupplierData, SUPPLIER_CATEGORIES, SupplierCategory } from '../../types/supplier';
import TaxRegimeDropdown from '../customers/TaxRegimeDropdown';

// Country codes configuration
const COUNTRY_CODES = [
  { code: '+52', country: 'MX', name: 'México', flag: '🇲🇽' },
  { code: '+1', country: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: '+1', country: 'CA', name: 'Canadá', flag: '🇨🇦' },
  { code: '+34', country: 'ES', name: 'España', flag: '🇪🇸' },
  { code: '+57', country: 'CO', name: 'Colombia', flag: '🇨🇴' },
  { code: '+54', country: 'AR', name: 'Argentina', flag: '🇦🇷' }
];

interface SupplierFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateSupplierData) => Promise<void>;
  editingSupplier?: Supplier | null;
  loading?: boolean;
}

const SupplierForm: React.FC<SupplierFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingSupplier,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateSupplierData>({
    supplier_name: '',
    supplier_category: 'Otros',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    description: '',
    rfc: '',
    postal_code: '',
    tax_regime: '',
    neighborhood: '',
    is_active: true
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [countryCode, setCountryCode] = useState('+52');

  // Reset form when modal opens/closes or editing supplier changes
  useEffect(() => {
    if (isOpen) {
      if (editingSupplier) {
        setFormData({
          supplier_name: editingSupplier.supplier_name,
          supplier_category: editingSupplier.supplier_category,
          contact_person: editingSupplier.contact_person || '',
          email: editingSupplier.email || '',
          phone: editingSupplier.phone || '',
          address: editingSupplier.address || '',
          description: editingSupplier.description || '',
          rfc: editingSupplier.rfc || '',
          postal_code: editingSupplier.postal_code || '',
          tax_regime: editingSupplier.tax_regime || '',
          neighborhood: editingSupplier.neighborhood || '',
          is_active: editingSupplier.is_active
        });
        // Extract country code from phone if it exists
        if (editingSupplier.phone) {
          const phoneWithCode = editingSupplier.phone;
          const foundCode = COUNTRY_CODES.find(country => phoneWithCode.startsWith(country.code));
          if (foundCode) {
            setCountryCode(foundCode.code);
            setFormData(prev => ({
              ...prev,
              phone: phoneWithCode.replace(foundCode.code, '').trim()
            }));
          }
        }
      } else {
        setFormData({
          supplier_name: '',
          supplier_category: 'Otros',
          contact_person: '',
          email: '',
          phone: '',
          address: '',
          description: '',
          rfc: '',
          postal_code: '',
          tax_regime: '',
          neighborhood: '',
          is_active: true
        });
        setCountryCode('+52');
      }
      setErrors({});
    }
  }, [isOpen, editingSupplier]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.supplier_name.trim()) {
      newErrors.supplier_name = 'El nombre del proveedor es requerido';
    }

    if (!formData.supplier_category) {
      newErrors.supplier_category = 'La categoría del proveedor es requerida';
    }

    // Email validation (optional but must be valid if provided)
    if (formData.email && formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El formato del email no es válido';
    }

    // Phone validation (optional but must be valid if provided)
    if (formData.phone && formData.phone.trim()) {
      const phoneRegex: { [key: string]: RegExp } = {
        '+52': /^\d{10}$/, // Mexico: 10 digits
        '+1': /^\d{10}$/,  // US/Canada: 10 digits
        '+34': /^\d{9}$/,  // Spain: 9 digits
        '+57': /^\d{10}$/, // Colombia: 10 digits
        '+54': /^\d{10}$/  // Argentina: 10 digits
      };
      const currentPhoneRegex = phoneRegex[countryCode] || /^\d+$/;

      if (!currentPhoneRegex.test(formData.phone)) {
        newErrors.phone = 'Formato de teléfono no válido para el país seleccionado';
      }
    }

    // RFC validation (optional but must be valid if provided)
    if (formData.rfc && formData.rfc.trim()) {
      const rfcRegex = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
      if (!rfcRegex.test(formData.rfc.toUpperCase())) {
        newErrors.rfc = 'El formato del RFC no es válido';
      }
    }

    // Postal code validation (optional but must be valid if provided)
    if (formData.postal_code && formData.postal_code.trim()) {
      if (!/^\d{5}$/.test(formData.postal_code)) {
        newErrors.postal_code = 'El código postal debe tener 5 dígitos';
      }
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
      // Combine country code with phone number if phone is provided
      const finalFormData = {
        ...formData,
        phone: formData.phone ? `${countryCode} ${formData.phone}` : '',
        rfc: formData.rfc ? formData.rfc.toUpperCase() : ''
      };
      
      await onSubmit(finalFormData);
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user makes selection
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleCountryCodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCountryCode(e.target.value);
  };

  // Get selected country data
  const getSelectedCountry = () => {
    return COUNTRY_CODES.find(country => country.code === countryCode) || COUNTRY_CODES[0];
  };

  // Format phone number for display
  const formatPhoneDisplay = () => {
    if (!formData.phone) return '';
    const selectedCountry = getSelectedCountry();
    return `${selectedCountry.code} ${formData.phone}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            {editingSupplier ? 'Editar Proveedor' : 'Agregar Proveedor'}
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
          {/* Basic Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Building className="w-5 h-5 mr-2 text-primary-600" />
              Información Básica
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Supplier Name */}
                <div>
                  <label htmlFor="supplier_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre del Proveedor *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      id="supplier_name"
                      name="supplier_name"
                      value={formData.supplier_name}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.supplier_name ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Ej: Distribuidora ABC"
                      disabled={loading}
                    />
                  </div>
                  {errors.supplier_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.supplier_name}</p>
                  )}
                </div>

                {/* Supplier Category */}
                <div>
                  <label htmlFor="supplier_category" className="block text-sm font-medium text-gray-700 mb-2">
                    Categoría del Proveedor *
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <select
                      id="supplier_category"
                      name="supplier_category"
                      value={formData.supplier_category}
                      onChange={handleSelectChange}
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all appearance-none ${
                        errors.supplier_category ? 'border-red-500' : 'border-gray-300'
                      }`}
                      disabled={loading}
                    >
                      {SUPPLIER_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                  {errors.supplier_category && (
                    <p className="mt-1 text-sm text-red-600">{errors.supplier_category}</p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Descripción
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                  placeholder="Describe los productos o servicios que ofrece este proveedor"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Contact Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-primary-600" />
              Información de Contacto
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Contact Person */}
              <div>
                <label htmlFor="contact_person" className="block text-sm font-medium text-gray-700 mb-2">
                  Persona de Contacto
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    id="contact_person"
                    name="contact_person"
                    value={formData.contact_person}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    placeholder="Nombre del contacto"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.email ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="contacto@proveedor.com"
                    disabled={loading}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              {/* Phone */}
              <div className="md:col-span-2">
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono
                </label>
                <div className={`flex border rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500 transition-all ${
                  errors.phone ? 'border-red-500' : 'border-gray-300'
                }`}>
                  {/* Country Code Dropdown */}
                  <div className="relative">
                    <select
                      value={countryCode}
                      onChange={handleCountryCodeChange}
                      className="appearance-none bg-gray-50 border-r border-gray-300 px-3 py-3 pr-8 text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-colors"
                      disabled={loading}
                    >
                      {COUNTRY_CODES.map((country) => (
                        <option key={`${country.code}-${country.country}`} value={country.code}>
                          {country.name}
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
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    className="flex-1 px-3 py-3 focus:outline-none text-gray-900 placeholder-gray-400"
                    placeholder="5512345678"
                    disabled={loading}
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
                )}
                {/* Phone Format Preview */}
                {formData.phone && (
                  <p className="mt-1 text-xs text-gray-500">
                    Formato completo: {formatPhoneDisplay()}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Address Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-primary-600" />
              Información de Dirección
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Address */}
              <div className="md:col-span-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                  Dirección
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                    placeholder="Dirección completa del proveedor"
                    disabled={loading}
                  />
                </div>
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="Nombre de la colonia"
                  disabled={loading}
                />
              </div>

              {/* Postal Code */}
              <div>
                <label htmlFor="postal_code" className="block text-sm font-medium text-gray-700 mb-2">
                  Código Postal
                </label>
                <input
                  type="text"
                  id="postal_code"
                  name="postal_code"
                  value={formData.postal_code}
                  onChange={handleChange}
                  maxLength={5}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                    errors.postal_code ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="12345"
                  disabled={loading}
                />
                {errors.postal_code && (
                  <p className="mt-1 text-sm text-red-600">{errors.postal_code}</p>
                )}
              </div>
            </div>
          </div>

          {/* Fiscal Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-primary-600" />
              Información Fiscal
            </h3>
            
            <div className="space-y-4">
              {/* RFC */}
              <div>
                <label htmlFor="rfc" className="block text-sm font-medium text-gray-700 mb-2">
                  RFC
                </label>
                <input
                  type="text"
                  id="rfc"
                  name="rfc"
                  value={formData.rfc}
                  onChange={handleChange}
                  maxLength={13}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                    errors.rfc ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="XAXX010101000"
                  disabled={loading}
                />
                {errors.rfc && (
                  <p className="mt-1 text-sm text-red-600">{errors.rfc}</p>
                )}
              </div>

              {/* Tax Regime */}
              <div>
                <TaxRegimeDropdown
                  selectedRegime={formData.tax_regime || ''}
                  onRegimeSelect={(regime) => setFormData(prev => ({ ...prev, tax_regime: regime }))}
                  error={errors.tax_regime}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                Proveedor activo
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Los proveedores inactivos no aparecerán en las listas de selección
              </p>
            </div>
            <button
              type="button"
              id="is_active"
              onClick={() => setFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
              disabled={loading}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                formData.is_active ? 'bg-success-600' : 'bg-gray-300'
              }`}
              aria-pressed={formData.is_active}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  formData.is_active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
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
                  {editingSupplier ? 'Actualizar' : 'Crear'} Proveedor
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SupplierForm;