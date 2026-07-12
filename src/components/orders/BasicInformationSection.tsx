import React from 'react';
import { FileText, User } from 'lucide-react';
import { CustomerWithDetails } from '../../types/customer';
import CustomerSearchDropdown from './CustomerSearchDropdown';

interface BasicInformationSectionProps {
  orderId: string;
  orderDate: string;
  orderNotes: string;
  selectedCustomer: CustomerWithDetails | null;
  isPaid: boolean;
  onCustomerSelect: (customer: CustomerWithDetails | null) => void;
  onOrderNotesChange: (notes: string) => void;
  onPaymentStatusChange: (isPaid: boolean) => void;
  errors: Record<string, string>;
  disabled?: boolean;
}

const BasicInformationSection: React.FC<BasicInformationSectionProps> = ({
  orderId,
  orderDate,
  orderNotes,
  selectedCustomer,
  isPaid,
  onCustomerSelect,
  onOrderNotesChange = () => {},
  onPaymentStatusChange,
  errors,
  disabled = false
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-primary-100 p-2 rounded-lg">
            <FileText className="w-5 h-5 text-primary-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            Información Básica
          </h2>
        </div>
        <div className="text-right hidden sm:block">
          <p className="text-xs text-gray-500">
            Fecha: {formatDate(orderDate)}
          </p>
        </div>
      </div>

      {/* Mobile ID and Date - Shown only on mobile */}
      <div className="sm:hidden mb-4 bg-gray-50 rounded-xl p-3">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-gray-600 text-xs">ID:</span>
            <p className="font-medium text-gray-900 truncate">
              {orderId || 'Auto-generado'}
            </p>
          </div>
          <div>
            <span className="text-gray-600 text-xs">Fecha:</span>
            <p className="font-medium text-gray-900">
              {formatDate(orderDate)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Customer Selection Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer Search Dropdown */}
          <div>
            <CustomerSearchDropdown
              selectedCustomer={selectedCustomer}
              onCustomerSelect={onCustomerSelect}
              error={errors.customer_id}
              disabled={disabled}
              required={true}
            />
          </div>

          {/* Payment Status Toggle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estado de Pago
            </label>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <label htmlFor="payment_status" className="text-sm font-medium text-gray-700">
                  Pagado
                </label>
              </div>
              <button
                type="button"
                id="payment_status"
                onClick={() => !disabled && onPaymentStatusChange(!isPaid)}
                disabled={disabled}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isPaid ? 'bg-success-600' : 'bg-gray-300'
                }`}
                aria-pressed={isPaid}
                aria-labelledby="payment_status_label"
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isPaid ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
        {/* Order Notes Section */}
        <div>
          <label htmlFor="order_notes" className="block text-sm font-medium text-gray-700 mb-2">
            Notas del Pedido
          </label>
          <textarea
            id="order_notes"
            value={orderNotes}
            onChange={(e) => onOrderNotesChange(e.target.value)}
            disabled={disabled}
            maxLength={500}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
            placeholder="Instrucciones especiales, preferencias del cliente, etc."
          />
        </div>
      </div>
    </div>
  );
};

export default BasicInformationSection;