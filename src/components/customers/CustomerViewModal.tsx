import React from 'react';
import { X, User, Mail, Phone, MapPin, FileText, AlertTriangle, Calendar, CreditCard, Building } from 'lucide-react';
import { CustomerWithDetails } from '../../types/customer';

interface CustomerViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerWithDetails | null;
}

const CustomerViewModal: React.FC<CustomerViewModalProps> = ({
  isOpen,
  onClose,
  customer
}) => {
  if (!isOpen || !customer) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTaxRegime = (regime: string) => {
    if (!regime) return null;
    const parts = regime.split(' ');
    const code = parts[0];
    const description = parts.slice(1).join(' ');
    return { code, description };
  };

  const hasBillingInfo = () => {
    return customer.billing_name || customer.rfc || customer.tax_regime || 
           customer.billing_street || customer.billing_exterior_number || 
           customer.billing_neighborhood || customer.billing_municipality || 
           customer.billing_state || customer.billing_postal_code;
  };

  const hasRestrictions = () => {
    return customer.customer_restrictions && 
           Array.isArray(customer.customer_restrictions) && 
           customer.customer_restrictions.length > 0;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-sm sm:max-w-2xl lg:max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        {/* Enhanced Header with Customer ID Badge */}
        <div className="relative bg-gradient-to-r from-primary-500 to-primary-600 text-white p-4 sm:p-6 rounded-t-xl sm:rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
              <div className="bg-white bg-opacity-20 p-2 sm:p-3 rounded-lg sm:rounded-xl backdrop-blur-sm flex-shrink-0">
                <User className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-2xl font-bold font-poppins truncate">
                  {customer.customer_name} {customer.customer_lastname}
                </h2>
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-3 mt-1 sm:mt-2">
                  <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-white bg-opacity-20 text-white backdrop-blur-sm w-fit">
                    ID: {customer.customer_id}
                  </span>
                  <span className="text-primary-100 text-xs sm:text-sm">
                    Desde {formatDate(customer.created_at).split(',')[0]}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 sm:p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors backdrop-blur-sm flex-shrink-0 ml-2"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </button>
          </div>
        </div>

        {/* Enhanced Content with Better Organization */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
          {/* Contact Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {/* Personal Information Card */}
            <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100">
              <div className="flex items-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
                <div className="bg-primary-100 p-1.5 sm:p-2 rounded-lg">
                  <User className="w-4 h-4 sm:w-5 sm:h-5 text-primary-600" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                  Información Personal
                </h3>
              </div>
              
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center space-x-2 sm:space-x-3 p-3 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                  <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm font-medium text-gray-700">Email</p>
                    <p className="text-sm sm:text-base text-gray-900 font-medium break-all">{customer.customer_email}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 sm:space-x-3 p-3 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                  <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm font-medium text-gray-700">Teléfono</p>
                    <p className="text-sm sm:text-base text-gray-900 font-medium">{customer.country_code} {customer.customer_phone}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address Information Card */}
            <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100">
              <div className="flex items-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
                <div className="bg-secondary-100 p-1.5 sm:p-2 rounded-lg">
                  <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-600" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                  Dirección de Entrega
                </h3>
              </div>
              
              <div className="space-y-3 sm:space-y-4">
                <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                  <div className="space-y-2 sm:space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[80px]">Dirección:</span>
                      <span className="text-sm sm:text-base text-gray-900 font-medium break-words">
                        {customer.customer_street} {customer.customer_street_number}
                        {customer.customer_interior_number && ` Int. ${customer.customer_interior_number}`}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[80px]">Colonia:</span>
                      <span className="text-sm sm:text-base text-gray-900 break-words">{customer.customer_colonia}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[80px]">Delegación:</span>
                      <span className="text-sm sm:text-base text-gray-900 break-words">{customer.customer_delegacion}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[80px]">C.P.:</span>
                      <span className="text-sm sm:text-base text-gray-900 font-mono">{customer.customer_postal_code}</span>
                    </div>
                  </div>
                </div>

                {customer.customer_delivery_instructions && (
                  <div className="p-3 sm:p-4 bg-blue-50 border border-blue-200 rounded-lg sm:rounded-xl">
                    <div className="flex items-start space-x-2 sm:space-x-2">
                      <FileText className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600 flex-shrink-0 mt-1 sm:mt-0.5" />
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-blue-800 mb-1">
                          Instrucciones de Entrega
                        </p>
                        <p className="text-xs sm:text-sm text-blue-700 leading-relaxed break-words">
                          {customer.customer_delivery_instructions}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Enhanced Dietary Restrictions Section */}
          {(customer.restriction_names && customer.restriction_names.length > 0) || hasRestrictions() && (
            <div className="bg-orange-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-orange-200">
              <div className="flex items-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
                <div className="bg-orange-100 p-1.5 sm:p-2 rounded-lg">
                  <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                  Restricciones Dietéticas
                </h3>
                {customer.restriction_names && customer.restriction_names.length > 0 && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-200 text-orange-800 ml-auto sm:ml-0">
                    {customer.restriction_names.length} restricción{customer.restriction_names.length !== 1 ? 'es' : ''}
                  </span>
                )}
                {hasRestrictions() && !customer.restriction_names && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-200 text-orange-800 ml-auto sm:ml-0">
                    {customer.customer_restrictions!.length} restricción{customer.customer_restrictions!.length !== 1 ? 'es' : ''}
                  </span>
                )}
              </div>
              
              {customer.restriction_names && customer.restriction_names.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {customer.restriction_names.map((restriction, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-2 p-2 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-orange-200 shadow-sm"
                    >
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-orange-500 rounded-full flex-shrink-0"></div>
                      <span className="text-xs sm:text-sm font-medium text-orange-900 break-words">
                        {restriction}
                      </span>
                    </div>
                  ))}
                </div>
              ) : hasRestrictions() ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {customer.customer_restrictions!.map((restrictionId, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-2 p-2 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-orange-200 shadow-sm"
                    >
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-orange-500 rounded-full flex-shrink-0"></div>
                      <span className="text-xs sm:text-sm font-medium text-orange-900 break-words">
                        ID: {restrictionId}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              
              <div className="mt-3 sm:mt-4 p-2 sm:p-3 bg-orange-100 rounded-lg">
                <p className="text-xs sm:text-xs text-orange-800">
                  <strong>Importante:</strong> Estas restricciones deben considerarse al preparar los menús del cliente.
                </p>
              </div>
            </div>
          )}

          {/* Billing Information Section */}
          {hasBillingInfo() && (
            <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100">
              <div className="flex items-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
                <div className="bg-secondary-100 p-1.5 sm:p-2 rounded-lg">
                  <Building className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-600" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                  Información de Facturación
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Fiscal Information */}
                <div className="space-y-3 sm:space-y-4">
                  <h4 className="text-base sm:text-lg font-medium text-gray-900 flex items-center">
                    <Building className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 text-gray-600" />
                    Datos Fiscales
                  </h4>
                  
                  {customer.billing_name && (
                    <div className="p-2 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                      <p className="text-xs sm:text-sm font-medium text-gray-700">Nombre de Facturación</p>
                      <p className="text-sm sm:text-base text-gray-900 font-medium break-words">{customer.billing_name}</p>
                    </div>
                  )}
                  
                  {customer.rfc && (
                    <div className="p-2 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                      <p className="text-xs sm:text-sm font-medium text-gray-700">RFC</p>
                      <p className="text-sm sm:text-base text-gray-900 font-mono font-medium break-all">{customer.rfc}</p>
                    </div>
                  )}
                  
                  {customer.tax_regime && (
                    <div className="p-2 sm:p-3 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                      <p className="text-xs sm:text-sm font-medium text-gray-700">Régimen Fiscal</p>
                      {(() => {
                        const regime = formatTaxRegime(customer.tax_regime);
                        return regime ? (
                          <div>
                            <p className="text-sm sm:text-base text-gray-900 font-medium break-words">{regime.description}</p>
                            <p className="text-xs sm:text-sm text-gray-600 font-mono">Código: {regime.code}</p>
                          </div>
                        ) : (
                          <p className="text-sm sm:text-base text-gray-900 break-words">{customer.tax_regime}</p>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Billing Address */}
                {(customer.billing_street || customer.billing_neighborhood || customer.billing_municipality) && (
                  <div className="space-y-3 sm:space-y-4">
                    <h4 className="text-base sm:text-lg font-medium text-gray-900 flex items-center">
                      <MapPin className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 text-gray-600" />
                      Dirección Fiscal
                    </h4>
                    
                    <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                      <div className="space-y-2 sm:space-y-2">
                        {customer.billing_street && (
                          <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                            <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[60px]">Calle:</span>
                            <span className="text-sm sm:text-base text-gray-900 break-words">
                              {customer.billing_street} {customer.billing_exterior_number}
                              {customer.billing_interior_number && ` Int. ${customer.billing_interior_number}`}
                            </span>
                          </div>
                        )}
                        {customer.billing_neighborhood && (
                          <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                            <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[60px]">Colonia:</span>
                            <span className="text-sm sm:text-base text-gray-900 break-words">{customer.billing_neighborhood}</span>
                          </div>
                        )}
                        {customer.billing_municipality && (
                          <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                            <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[60px]">Municipio:</span>
                            <span className="text-sm sm:text-base text-gray-900 break-words">{customer.billing_municipality}</span>
                          </div>
                        )}
                        {customer.billing_state && (
                          <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                            <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[60px]">Estado:</span>
                            <span className="text-sm sm:text-base text-gray-900 break-words">{customer.billing_state}</span>
                          </div>
                        )}
                        {customer.billing_postal_code && (
                          <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0 sm:space-x-2">
                            <span className="text-xs sm:text-sm font-medium text-gray-700 sm:min-w-[60px]">C.P.:</span>
                            <span className="text-sm sm:text-base text-gray-900 font-mono">{customer.billing_postal_code}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Additional Notes Section */}
          {customer.customer_notes && (
            <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100">
              <div className="flex items-center space-x-2 sm:space-x-3 mb-3 sm:mb-4">
                <div className="bg-accent-100 p-1.5 sm:p-2 rounded-lg">
                  <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-accent-600" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                  Notas Adicionales
                </h3>
              </div>
              <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                <p className="text-sm sm:text-base text-gray-900 leading-relaxed whitespace-pre-wrap break-words">
                  {customer.customer_notes}
                </p>
              </div>
            </div>
          )}

          {/* Enhanced Metadata Section */}
          <div className="bg-gray-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100">
            <div className="flex items-center space-x-2 sm:space-x-3 mb-3 sm:mb-4">
              <div className="bg-gray-200 p-1.5 sm:p-2 rounded-lg">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
                Información del Sistema
              </h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                <div className="flex items-center space-x-1 sm:space-x-2 mb-1 sm:mb-2">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-success-600" />
                  <span className="text-xs sm:text-sm font-medium text-gray-700">Fecha de Registro</span>
                </div>
                <p className="text-sm sm:text-base text-gray-900 font-medium break-words">{formatDate(customer.created_at)}</p>
              </div>
              
              <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border border-gray-200">
                <div className="flex items-center space-x-1 sm:space-x-2 mb-1 sm:mb-2">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600" />
                  <span className="text-xs sm:text-sm font-medium text-gray-700">Última Actualización</span>
                </div>
                <p className="text-sm sm:text-base text-gray-900 font-medium break-words">{formatDate(customer.updated_at)}</p>
              </div>
            </div>
          </div>

          {/* Enhanced Action Button */}
          <div className="flex justify-center pt-4 sm:pt-6 border-t border-gray-200">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg sm:rounded-xl transition-all duration-200 transform hover:scale-105 font-medium shadow-lg text-sm sm:text-base"
            >
              Cerrar Detalles
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerViewModal;