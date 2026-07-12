import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, User, Mail, Phone, MapPin, FileText, TriangleAlert as AlertTriangle, CreditCard, ChevronRight, ChevronDown, ClipboardList } from 'lucide-react';
import { CreateCustomerData, CustomerWithDetails } from '../types/customer';
import { customerService } from '../services/customerService';
import TaxRegimeDropdown from '../components/customers/TaxRegimeDropdown';
import { getCompatibleCfdiUses, isCfdiUseCompatible } from '../types/facturamaConfig';
import RestrictionSelector from '../components/customers/RestrictionSelector';
import FamilyMembersAssociation from '../components/customers/FamilyMembersAssociation';
import DelegacionDropdown from '../components/customers/DelegacionDropdown';

const EditarCliente: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [formData, setFormData] = useState<CreateCustomerData>({
    customer_name: '',
    customer_lastname: '',
    customer_email: '',
    customer_phone: '',
    customer_street: '',
    customer_street_number: '',
    customer_interior_number: '',
    customer_colonia: '',
    customer_delegacion: '',
    customer_postal_code: '',
    customer_delivery_instructions: '',
    customer_restrictions: [],
    customer_notes: '',
    special_instructions: '',
    billing_name: '',
    rfc: '',
    tax_regime: '',
    billing_street: '',
    billing_exterior_number: '',
    billing_interior_number: '',
    billing_neighborhood: '',
    billing_municipality: '',
    billing_state: '',
    billing_postal_code: '',
    cfdi_use: 'G03'
  });

  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showBillingInfo, setShowBillingInfo] = useState(false);

  // Load customer data on component mount
  useEffect(() => {
    if (id) {
      loadCustomerData(id);
    }
  }, [id]);

  const loadCustomerData = async (customerId: string) => {
    try {
      setDataLoading(true);
      setError(null);
      const customer = await customerService.getCustomerById(customerId);
      if (customer) {
        setFormData({
          customer_name: customer.customer_name,
          customer_lastname: customer.customer_lastname,
          customer_email: customer.customer_email,
          customer_phone: customer.customer_phone,
          customer_street: customer.customer_street,
          customer_street_number: customer.customer_street_number,
          customer_interior_number: customer.customer_interior_number,
          customer_colonia: customer.customer_colonia,
          customer_delegacion: customer.customer_delegacion,
          customer_postal_code: customer.customer_postal_code,
          customer_delivery_instructions: customer.customer_delivery_instructions,
          customer_restrictions: customer.customer_restrictions || [],
          customer_notes: customer.customer_notes,
          special_instructions: customer.special_instructions || '',
          billing_name: customer.billing_name,
          rfc: customer.rfc,
          tax_regime: customer.tax_regime,
          billing_street: customer.billing_street,
          billing_exterior_number: customer.billing_exterior_number,
          billing_interior_number: customer.billing_interior_number,
          billing_neighborhood: customer.billing_neighborhood,
          billing_municipality: customer.billing_municipality,
          billing_state: customer.billing_state,
          billing_postal_code: customer.billing_postal_code,
          cfdi_use: customer.cfdi_use || 'G03'
        });
        
        // Ensure country_code is set with a default value if missing
        if (!customer.country_code) {
          setFormData(prev => ({ ...prev, country_code: '+52' }));
        }
        
        // Show billing info if any billing data exists
        if (customer.billing_name || customer.rfc || customer.tax_regime || 
            customer.billing_street || customer.billing_exterior_number || 
            customer.billing_neighborhood || customer.billing_municipality || 
            customer.billing_state || customer.billing_postal_code) {
          setShowBillingInfo(true);
        }
      } else {
        setError('Cliente no encontrado');
      }
    } catch (err) {
      console.error('Error loading customer data:', err);
      setError('Error al cargar los datos del cliente');
    } finally {
      setDataLoading(false);
    }
  };

  const handleRestrictionsChange = (restrictions: string[]) => {
    setFormData(prev => ({
      ...prev,
      customer_restrictions: restrictions
    }));
  };

  const handleBackClick = () => {
    navigate('/clientes');
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required field validations
    if (!formData.customer_name.trim()) {
      newErrors.customer_name = 'El nombre es requerido';
    }

    if (!formData.customer_lastname.trim()) {
      newErrors.customer_lastname = 'El apellido es requerido';
    }

    if (formData.customer_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customer_email)) {
      newErrors.customer_email = 'El formato del email no es válido';
    }

    if (!formData.customer_phone.trim()) {
      newErrors.customer_phone = 'El teléfono es requerido';
    } else if (!/^\d{10}$/.test(formData.customer_phone)) {
      newErrors.customer_phone = 'El teléfono debe tener exactamente 10 dígitos sin espacios';
    }

    if (!formData.customer_street.trim()) {
      newErrors.customer_street = 'La calle es requerida';
    }

    if (!formData.customer_street_number.trim()) {
      newErrors.customer_street_number = 'El número exterior es requerido';
    }

    if (!formData.customer_colonia.trim()) {
      newErrors.customer_colonia = 'La colonia es requerida';
    }

    if (!formData.customer_delegacion.trim()) {
      newErrors.customer_delegacion = 'La delegación es requerida';
    }

    if (!formData.customer_postal_code.trim()) {
      newErrors.customer_postal_code = 'El código postal es requerido';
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

      await customerService.updateCustomer(id, formData);
      navigate('/clientes');
    } catch (err: any) {
      console.error('Error updating customer:', err);
      setError(err.message || 'Error al actualizar el cliente');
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

  if (dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando datos del cliente...</span>
        </div>
      </div>
    );
  }

  if (!formData.customer_name && !dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Cliente no encontrado</h2>
          <p className="text-gray-600 mb-4">El cliente que intentas editar no existe o no se pudo cargar.</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Clientes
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
              aria-label="Volver a Clientes"
              title="Volver a Clientes"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Editar Cliente
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Modificar información del cliente {formData.customer_name} {formData.customer_lastname}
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
            {/* Personal Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <User className="w-5 h-5 mr-2 text-primary-600" />
                Información Personal
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <div>
                  <label htmlFor="customer_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    id="customer_name"
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.customer_name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Nombre del cliente"
                    disabled={loading}
                  />
                  {errors.customer_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_name}</p>
                  )}
                </div>

                {/* Last Name */}
                <div>
                  <label htmlFor="customer_lastname" className="block text-sm font-medium text-gray-700 mb-2">
                    Apellido *
                  </label>
                  <input
                    type="text"
                    id="customer_lastname"
                    name="customer_lastname"
                    value={formData.customer_lastname}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.customer_lastname ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Apellido del cliente"
                    disabled={loading}
                  />
                  {errors.customer_lastname && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_lastname}</p>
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

                {/* Phone */}
                <div>
                  <label htmlFor="customer_phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Teléfono *
                  </label>
                  <div className={`flex border rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500 transition-all ${
                    errors.customer_phone ? 'border-red-500' : 'border-gray-300'
                  }`}>
                    {/* Country Code Dropdown */}
                    <div className="relative">
                      <select
                        name="country_code"
                        value={formData.country_code || '+52'}
                        onChange={handleChange}
                        className="appearance-none bg-gray-50 border-r border-gray-300 px-3 py-3 pr-8 text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-colors"
                        disabled={loading}
                      >
                        <option value="+52">México</option>
                        <option value="+1">Estados Unidos</option>
                        <option value="+1">Canadá</option>
                        <option value="+34">España</option>
                        <option value="+57">Colombia</option>
                        <option value="+54">Argentina</option>
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>
                    
                    {/* Country Code Display */}
                    <div className="flex items-center px-3 bg-gray-50 border-r border-gray-300 text-sm font-medium text-gray-600">
                      {formData.country_code || '+52'}
                    </div>
                    
                    {/* Phone Input */}
                    <input
                      type="tel"
                      id="customer_phone"
                      name="customer_phone"
                      value={formData.customer_phone}
                      onChange={handleChange}
                      maxLength={10}
                      pattern="[0-9]{10}"
                      className="flex-1 px-3 py-3 focus:outline-none text-gray-900 placeholder-gray-400"
                      placeholder="5512345678"
                      disabled={loading}
                    />
                  </div>
                  {errors.customer_phone && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_phone}</p>
                  )}
                  {/* Phone Format Preview */}
                  {formData.customer_phone && (
                    <p className="mt-1 text-xs text-gray-500">
                      Formato completo: {(formData.country_code || '+52')} {formData.customer_phone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Address Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                Dirección de Entrega
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Street */}
                <div className="md:col-span-2">
                  <label htmlFor="customer_street" className="block text-sm font-medium text-gray-700 mb-2">
                    Calle *
                  </label>
                  <input
                    type="text"
                    id="customer_street"
                    name="customer_street"
                    value={formData.customer_street}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.customer_street ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Nombre de la calle"
                    disabled={loading}
                  />
                  {errors.customer_street && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_street}</p>
                  )}
                </div>

                {/* Street Number */}
                <div>
                  <label htmlFor="customer_street_number" className="block text-sm font-medium text-gray-700 mb-2">
                    Número Exterior *
                  </label>
                  <input
                    type="text"
                    id="customer_street_number"
                    name="customer_street_number"
                    value={formData.customer_street_number}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.customer_street_number ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="123"
                    disabled={loading}
                  />
                  {errors.customer_street_number && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_street_number}</p>
                  )}
                </div>

                {/* Interior Number */}
                <div>
                  <label htmlFor="customer_interior_number" className="block text-sm font-medium text-gray-700 mb-2">
                    Número Interior
                  </label>
                  <input
                    type="text"
                    id="customer_interior_number"
                    name="customer_interior_number"
                    value={formData.customer_interior_number}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    placeholder="Apt 4B"
                    disabled={loading}
                  />
                </div>

                {/* Colonia */}
                <div>
                  <label htmlFor="customer_colonia" className="block text-sm font-medium text-gray-700 mb-2">
                    Colonia *
                  </label>
                  <input
                    type="text"
                    id="customer_colonia"
                    name="customer_colonia"
                    value={formData.customer_colonia}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.customer_colonia ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Nombre de la colonia"
                    disabled={loading}
                  />
                  {errors.customer_colonia && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_colonia}</p>
                  )}
                </div>

                {/* Delegación */}
                <div>
                  <DelegacionDropdown
                    selectedDelegacion={formData.customer_delegacion}
                    onDelegacionSelect={(delegacion) => {
                      setFormData(prev => ({
                        ...prev,
                        customer_delegacion: delegacion
                      }));

                      if (delegacion && errors.customer_delegacion) {
                        setErrors(prev => ({ ...prev, customer_delegacion: '' }));
                      }
                    }}
                    error={errors.customer_delegacion}
                    disabled={loading}
                    required={true}
                  />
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
                    placeholder="12345"
                    disabled={loading}
                  />
                  {errors.customer_postal_code && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_postal_code}</p>
                  )}
                </div>
              </div>

              {/* Delivery Instructions */}
              <div className="mt-6">
                <label htmlFor="customer_delivery_instructions" className="block text-sm font-medium text-gray-700 mb-2">
                  Notas de Entrega
                </label>
                <textarea
                  id="customer_delivery_instructions"
                  name="customer_delivery_instructions"
                  value={formData.customer_delivery_instructions}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                  placeholder="Instrucciones especiales para la entrega (ej: tocar el timbre, dejar en portería, etc.)"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Dietary Restrictions Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-primary-600" />
                Restricciones Dietéticas
              </h2>

              <RestrictionSelector
                selectedRestrictions={formData.customer_restrictions || []}
                onRestrictionsChange={handleRestrictionsChange}
                disabled={loading}
              />

              {/* Special Instructions (Kitchen) */}
              <div className="mt-6">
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
            </div>

            {/* Family Members Section */}
            {id && (
              <div>
                <FamilyMembersAssociation
                  customerId={id}
                  customerAddress={{
                    customer_street: formData.customer_street || '',
                    customer_street_number: formData.customer_street_number || '',
                    customer_interior_number: formData.customer_interior_number || '',
                    customer_colonia: formData.customer_colonia || '',
                    customer_delegacion: formData.customer_delegacion || '',
                    customer_postal_code: formData.customer_postal_code || '',
                    customer_delivery_instructions: formData.customer_delivery_instructions || '',
                    customer_phone: formData.customer_phone || '',
                    country_code: (formData as any).country_code || '+52',
                  }}
                  onCreateNewMember={(prefillData) => {
                    const params = new URLSearchParams({
                      prefill: JSON.stringify(prefillData),
                      linkTo: id,
                    });
                    navigate(`/clientes/nuevo?${params.toString()}`);
                  }}
                />
              </div>
            )}

            {/* Additional Notes Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-600" />
                Notas Adicionales
              </h2>
              <textarea
                id="customer_notes"
                name="customer_notes"
                value={formData.customer_notes}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                placeholder="Notas adicionales sobre el cliente (preferencias, alergias especiales, etc.)"
                disabled={loading}
              />
            </div>

            {/* Billing Information Section */}
            <div>
              {/* Toggle Button */}
              <button
                type="button"
                onClick={() => setShowBillingInfo(!showBillingInfo)}
                className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors mb-6"
                disabled={loading}
              >
                <div className="flex items-center space-x-3">
                  <div className="bg-secondary-100 p-2 rounded-lg">
                    <CreditCard className="w-5 h-5 text-secondary-600" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Información de Facturación
                    </h2>
                    <p className="text-sm text-gray-600">
                      Datos fiscales para emisión de facturas (opcional)
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${showBillingInfo ? 'rotate-90' : ''}`} />
              </button>

              {/* Billing Form Fields */}
              {showBillingInfo && (
                <div className="space-y-6 border border-gray-200 rounded-xl p-6 bg-gray-50">
                  {/* Billing Name and RFC */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="billing_name" className="block text-sm font-medium text-gray-700 mb-2">
                        Nombre de Facturación
                      </label>
                      <input
                        type="text"
                        id="billing_name"
                        name="billing_name"
                        value={formData.billing_name}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                          errors.billing_name ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Nombre o razón social"
                        disabled={loading}
                      />
                      {errors.billing_name && (
                        <p className="mt-1 text-sm text-red-600">{errors.billing_name}</p>
                      )}
                    </div>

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
                  </div>

                  {/* Tax Regime + CFDI Use */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <TaxRegimeDropdown
                        selectedRegime={formData.tax_regime}
                        onRegimeSelect={(regime) => {
                          const currentCfdiUse = formData.cfdi_use || 'G03';
                          const compatibleUses = getCompatibleCfdiUses(regime);
                          const stillCompatible = compatibleUses.some(u => u.key === currentCfdiUse);
                          setFormData(prev => ({
                            ...prev,
                            tax_regime: regime,
                            cfdi_use: stillCompatible ? currentCfdiUse : (compatibleUses[0]?.key || 'S01'),
                          }));
                        }}
                        error={errors.tax_regime}
                        disabled={loading}
                      />
                    </div>
                    <div>
                      <label htmlFor="cfdi_use" className="block text-sm font-medium text-gray-700 mb-2">
                        Uso CFDI
                      </label>
                      <select
                        id="cfdi_use"
                        name="cfdi_use"
                        value={formData.cfdi_use || 'G03'}
                        onChange={handleChange}
                        disabled={loading}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                      >
                        {getCompatibleCfdiUses(formData.tax_regime || '').map(u => (
                          <option key={u.key} value={u.key}>{u.label}</option>
                        ))}
                      </select>
                      {formData.tax_regime && !isCfdiUseCompatible(formData.tax_regime, formData.cfdi_use || 'G03') ? (
                        <p className="mt-1 text-xs text-red-600">
                          El uso CFDI seleccionado no es válido para este régimen fiscal.
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-gray-500">
                          {formData.tax_regime
                            ? 'Opciones filtradas según el régimen fiscal seleccionado'
                            : 'Uso que el receptor dará a la factura (catálogo SAT)'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Billing Address */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      Dirección Fiscal
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Street */}
                      <div className="md:col-span-2">
                        <label htmlFor="billing_street" className="block text-sm font-medium text-gray-700 mb-2">
                          Calle
                        </label>
                        <input
                          type="text"
                          id="billing_street"
                          name="billing_street"
                          value={formData.billing_street}
                          onChange={handleChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_street ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="Nombre de la calle"
                          disabled={loading}
                        />
                        {errors.billing_street && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_street}</p>
                        )}
                      </div>

                      {/* Exterior Number */}
                      <div>
                        <label htmlFor="billing_exterior_number" className="block text-sm font-medium text-gray-700 mb-2">
                          Número Exterior
                        </label>
                        <input
                          type="text"
                          id="billing_exterior_number"
                          name="billing_exterior_number"
                          value={formData.billing_exterior_number}
                          onChange={handleChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_exterior_number ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="123"
                          disabled={loading}
                        />
                        {errors.billing_exterior_number && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_exterior_number}</p>
                        )}
                      </div>

                      {/* Interior Number */}
                      <div>
                        <label htmlFor="billing_interior_number" className="block text-sm font-medium text-gray-700 mb-2">
                          Número Interior
                        </label>
                        <input
                          type="text"
                          id="billing_interior_number"
                          name="billing_interior_number"
                          value={formData.billing_interior_number}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                          placeholder="Apt 4B"
                          disabled={loading}
                        />
                      </div>

                      {/* Neighborhood */}
                      <div>
                        <label htmlFor="billing_neighborhood" className="block text-sm font-medium text-gray-700 mb-2">
                          Colonia
                        </label>
                        <input
                          type="text"
                          id="billing_neighborhood"
                          name="billing_neighborhood"
                          value={formData.billing_neighborhood}
                          onChange={handleChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_neighborhood ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="Nombre de la colonia"
                          disabled={loading}
                        />
                        {errors.billing_neighborhood && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_neighborhood}</p>
                        )}
                      </div>

                      {/* Municipality */}
                      <div>
                        <label htmlFor="billing_municipality" className="block text-sm font-medium text-gray-700 mb-2">
                          Municipio / Delegación
                        </label>
                        <input
                          type="text"
                          id="billing_municipality"
                          name="billing_municipality"
                          value={formData.billing_municipality}
                          onChange={handleChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_municipality ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="Municipio o delegación"
                          disabled={loading}
                        />
                        {errors.billing_municipality && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_municipality}</p>
                        )}
                      </div>

                      {/* State */}
                      <div>
                        <label htmlFor="billing_state" className="block text-sm font-medium text-gray-700 mb-2">
                          Estado
                        </label>
                        <input
                          type="text"
                          id="billing_state"
                          name="billing_state"
                          value={formData.billing_state}
                          onChange={handleChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_state ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="Estado"
                          disabled={loading}
                        />
                        {errors.billing_state && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_state}</p>
                        )}
                      </div>

                      {/* Postal Code */}
                      <div>
                        <label htmlFor="billing_postal_code" className="block text-sm font-medium text-gray-700 mb-2">
                          Código Postal
                        </label>
                        <input
                          type="text"
                          id="billing_postal_code"
                          name="billing_postal_code"
                          value={formData.billing_postal_code}
                          onChange={handleChange}
                          maxLength={5}
                          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                            errors.billing_postal_code ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="12345"
                          disabled={loading}
                        />
                        {errors.billing_postal_code && (
                          <p className="mt-1 text-sm text-red-600">{errors.billing_postal_code}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Info Box */}
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <div className="flex items-start space-x-2">
                      <CreditCard className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Información de facturación:</p>
                        <ul className="space-y-1 text-blue-700">
                          <li>• Esta información es opcional y solo se requiere para clientes que necesiten factura</li>
                          <li>• El RFC debe ser válido según el formato del SAT</li>
                          <li>• El régimen fiscal debe corresponder al tipo de contribuyente</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
                    Actualizar Cliente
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

export default EditarCliente;