import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Loader2,
  AlertCircle,
  Building,
  User,
  Mail,
  Phone,
  MapPin,
  FileText,
  ChevronDown,
  CreditCard,
  ChevronRight
} from 'lucide-react';
import { CreateSupplierData, Supplier } from '../../../types/supplier';
import { SUPPLIER_CATEGORIES, SupplierCategory } from '../../../types/supplier';
import { supplierService } from '../../../services/supplierService';
import TaxRegimeDropdown from '../../../components/customers/TaxRegimeDropdown';

// Country codes configuration
const COUNTRY_CODES = [
  { code: '+52', country: 'MX', name: 'México', flag: '🇲🇽' },
  { code: '+1', country: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: '+1', country: 'CA', name: 'Canadá', flag: '🇨🇦' },
  { code: '+34', country: 'ES', name: 'España', flag: '🇪🇸' },
  { code: '+57', country: 'CO', name: 'Colombia', flag: '🇨🇴' },
  { code: '+54', country: 'AR', name: 'Argentina', flag: '🇦🇷' }
];

const EditarProveedor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  
  // Determine the correct back path based on current location
  const getBackPath = () => {
    if (location.pathname.includes('/contabilidad/gastos/')) {
      return '/contabilidad/gastos/proveedores';
    }
    return '/menus/ingredientes/proveedores';
  };
  
  const [formData, setFormData] = useState<CreateSupplierData>({
    supplier_name: '',
    supplier_category: 'Otros',
    description: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    rfc: '',
    postal_code: '',
    tax_regime: '',
    neighborhood: '',
    is_active: true,
    country_code: '+52'
  });

  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showFiscalInfo, setShowFiscalInfo] = useState(false);

  // Load supplier data on component mount
  useEffect(() => {
    if (id) {
      loadSupplierData(id);
    }
  }, [id]);

  const loadSupplierData = async (supplierId: string) => {
    try {
      setDataLoading(true);
      setError(null);
      const supplier = await supplierService.getSupplierById(supplierId);
      if (supplier) {
        // Extract country code from phone if it exists
        let extractedCountryCode = '+52';
        let cleanPhone = supplier.phone || '';
        
        if (supplier.phone) {
          const foundCode = COUNTRY_CODES.find(country => supplier.phone.startsWith(country.code));
          if (foundCode) {
            extractedCountryCode = foundCode.code;
            cleanPhone = supplier.phone.replace(foundCode.code, '').trim();
          }
        }

        setFormData({
          supplier_name: supplier.supplier_name,
          supplier_category: supplier.supplier_category,
          description: supplier.description,
          contact_person: supplier.contact_person,
          email: supplier.email,
          phone: cleanPhone,
          address: supplier.address,
          rfc: supplier.rfc,
          postal_code: supplier.postal_code,
          tax_regime: supplier.tax_regime,
          neighborhood: supplier.neighborhood,
          is_active: supplier.is_active,
          country_code: extractedCountryCode
        });
        
        // Show fiscal info if any fiscal data exists
        if (supplier.rfc || supplier.tax_regime) {
          setShowFiscalInfo(true);
        }
      } else {
        setError('Proveedor no encontrado');
      }
    } catch (err) {
      console.error('Error loading supplier data:', err);
      setError('Error al cargar los datos del proveedor');
    } finally {
      setDataLoading(false);
    }
  };

  // Get selected country data
  const getSelectedCountry = () => {
    return COUNTRY_CODES.find(country => country.code === formData.country_code) || COUNTRY_CODES[0];
  };

  // Format phone number for display
  const formatPhoneDisplay = () => {
    if (!formData.phone) return '';
    const selectedCountry = getSelectedCountry();
    return `${selectedCountry.code} ${formData.phone}`;
  };

  const handleBackClick = () => {
    navigate('/menus/ingredientes/proveedores');
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required field validations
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
      const currentPhoneRegex = phoneRegex[formData.country_code] || /^\d+$/;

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
    
    if (!validateForm() || !id) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Combine country code with phone number if phone is provided
      const finalFormData = {
        ...formData,
        phone: formData.phone ? `${formData.country_code} ${formData.phone}` : '',
        rfc: formData.rfc ? formData.rfc.toUpperCase() : ''
      };
      
      await supplierService.updateSupplier(id, finalFormData);
      navigate(getBackPath());
    } catch (err) {
      console.error('Error updating supplier:', err);
      setError('Error al actualizar el proveedor');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

  if (dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando datos del proveedor...</span>
        </div>
      </div>
    );
  }

  if (!formData.supplier_name && !dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Proveedor no encontrado</h2>
          <p className="text-gray-600 mb-4">El proveedor que intentas editar no existe o no se pudo cargar.</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Proveedores
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Proveedores"
              title="Volver a Proveedores"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Editar Proveedor
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Modificar información del proveedor {formData.supplier_name}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-3 lg:px-4 py-3 rounded-xl flex items-center space-x-2 mx-1 lg:mx-0">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm lg:text-base">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8 space-y-6 lg:space-y-8 mx-1 lg:mx-0">
            {/* Basic Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Building className="w-5 h-5 mr-2 text-primary-600" />
                Información Básica
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Supplier Name */}
                <div>
                  <label htmlFor="supplier_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre del Proveedor *
                  </label>
                  <input
                    type="text"
                    id="supplier_name"
                    name="supplier_name"
                    value={formData.supplier_name}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.supplier_name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Nombre de la empresa proveedora"
                    disabled={loading}
                  />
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
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <User className="w-5 h-5 mr-2 text-primary-600" />
                Información de Contacto
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                      placeholder="Nombre del contacto principal"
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
                  <label htmlFor="customer_phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Teléfono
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
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                Información de Dirección
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Address */}
                <div className="md:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                    Dirección
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                    placeholder="Dirección completa del proveedor"
                    disabled={loading}
                  />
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
              {/* Toggle Button */}
              <button
                type="button"
                onClick={() => setShowFiscalInfo(!showFiscalInfo)}
                className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors mb-6"
                disabled={loading}
              >
                <div className="flex items-center space-x-3">
                  <div className="bg-secondary-100 p-2 rounded-lg">
                    <CreditCard className="w-5 h-5 text-secondary-600" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Información Fiscal
                    </h2>
                    <p className="text-sm text-gray-600">
                      Datos fiscales del proveedor (opcional)
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${showFiscalInfo ? 'rotate-90' : ''}`} />
              </button>

              {/* Fiscal Form Fields */}
              {showFiscalInfo && (
                <div className="space-y-6 border border-gray-200 rounded-xl p-6 bg-gray-50">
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
                      selectedRegime={formData.tax_regime}
                      onRegimeSelect={(regime) => setFormData(prev => ({ ...prev, tax_regime: regime }))}
                      error={errors.tax_regime}
                      disabled={loading}
                    />
                  </div>

                  {/* Info Box */}
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <div className="flex items-start space-x-2">
                      <CreditCard className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Información fiscal:</p>
                        <ul className="space-y-1 text-blue-700">
                          <li>• Esta información es opcional y solo se requiere para proveedores que emitan facturas</li>
                          <li>• El RFC debe ser válido según el formato del SAT</li>
                          <li>• El régimen fiscal debe corresponder al tipo de contribuyente</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Active Status */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-600" />
                Estado del Proveedor
              </h2>
              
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
            </div>

            {/* Form Actions */}
            <div className="flex space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={handleBackClick}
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
                    Actualizando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Actualizar Proveedor
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditarProveedor;