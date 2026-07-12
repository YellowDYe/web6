import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, AlertCircle, UtensilsCrossed, User as UserIcon, Mail } from 'lucide-react';
import { OrderWithDetails, UpdateOrderData } from '../../types/order';
import { orderService } from '../../services/orderService';

interface OrderEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  order: OrderWithDetails | null;
}

const OrderEditModal: React.FC<OrderEditModalProps> = ({
  isOpen,
  onClose,
  onSave,
  order
}) => {
  const [formData, setFormData] = useState<UpdateOrderData>({
    order_customer_name: '',
    order_customer_email: '',
    delivery_date: null,
    order_total_price: 0,
    order_invoice_number: '',
    order_status: 'pending',
    order_notes: null
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or order changes
  useEffect(() => {
    if (isOpen && order) {
      setFormData({
        order_customer_name: order.order_customer_name,
        order_customer_email: order.order_customer_email,
        delivery_date: order.delivery_date,
        order_total_price: order.order_total_price,
        order_invoice_number: order.order_invoice_number,
        order_status: order.order_status,
        order_notes: order.order_notes
      });
      setErrors({});
      setError(null);
    }
  }, [isOpen, order]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.order_customer_name?.trim()) {
      newErrors.order_customer_name = 'El nombre del cliente es requerido';
    }

    if (!formData.order_customer_email?.trim()) {
      newErrors.order_customer_email = 'El email del cliente es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.order_customer_email)) {
      newErrors.order_customer_email = 'El formato del email no es válido';
    }

    if (!formData.delivery_date) {
      newErrors.delivery_date = 'La fecha de entrega es requerida';
    } else {
      const selectedDate = new Date(formData.delivery_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        newErrors.delivery_date = 'La fecha de entrega no puede ser en el pasado';
      }
    }

    if (formData.order_notes && formData.order_notes.length > 500) {
      newErrors.order_notes = 'Las notas no pueden exceder 500 caracteres';
    }

    if (!formData.order_total_price || formData.order_total_price <= 0) {
      newErrors.order_total_price = 'El precio total debe ser mayor a 0';
    }

    if (!formData.order_invoice_number?.trim()) {
      newErrors.order_invoice_number = 'El número de factura es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !order) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      await orderService.updateOrder(order.id, formData);
      onSave();
      onClose();
    } catch (err) {
      console.error('Error updating order:', err);
      setError('Error al actualizar el pedido');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-primary-100 p-2 rounded-lg">
              <UtensilsCrossed className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                Editar Pedido
              </h2>
              <p className="text-sm text-gray-600">
                {order.order_id} • {formatDate(order.created_at)}
              </p>
            </div>
          </div>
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
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {/* Customer Name */}
          <div>
            <label htmlFor="order_customer_name" className="block text-sm font-medium text-gray-700 mb-2">
              Nombre del Cliente *
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="order_customer_name"
                name="order_customer_name"
                value={formData.order_customer_name || ''}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.order_customer_name ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Nombre completo del cliente"
                disabled={loading}
              />
            </div>
            {errors.order_customer_name && (
              <p className="mt-1 text-sm text-red-600">{errors.order_customer_name}</p>
            )}
          </div>

          {/* Customer Email */}
          <div>
            <label htmlFor="order_customer_email" className="block text-sm font-medium text-gray-700 mb-2">
              Email del Cliente *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="email"
                id="order_customer_email"
                name="order_customer_email"
                value={formData.order_customer_email || ''}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.order_customer_email ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="email@cliente.com"
                disabled={loading}
              />
            </div>
            {errors.order_customer_email && (
              <p className="mt-1 text-sm text-red-600">{errors.order_customer_email}</p>
            )}
          </div>

          {/* Order Status */}
          <div>
            <label htmlFor="order_status" className="block text-sm font-medium text-gray-700 mb-2">
              Estado del Pedido *
            </label>
            <select
              id="order_status"
              name="order_status"
              value={formData.order_status || 'pending'}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={loading}
            >
              <option value="pending">Pendiente</option>
              <option value="processing">Procesando</option>
              <option value="completed">Completado</option>
              <option value="delivered">Entregado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>

          {/* Delivery Date */}
          <div>
            <label htmlFor="delivery_date" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha de Entrega *
            </label>
            <input
              type="date"
              id="delivery_date"
              name="delivery_date"
              value={formData.delivery_date || ''}
              onChange={handleChange}
              min={(() => {
                const today = new Date();
                const year = today.getFullYear();
                const month = String(today.getMonth() + 1).padStart(2, '0');
                const day = String(today.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
              })()}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.delivery_date ? 'border-red-500' : 'border-gray-300'
              }`}
              disabled={loading}
            />
            {errors.delivery_date && (
              <p className="mt-1 text-sm text-red-600">{errors.delivery_date}</p>
            )}
          </div>

          {/* Total Price */}
          <div>
            <label htmlFor="order_total_price" className="block text-sm font-medium text-gray-700 mb-2">
              Precio Total (MXN) *
            </label>
            <input
              type="number"
              id="order_total_price"
              name="order_total_price"
              value={formData.order_total_price || 0}
              onChange={handleChange}
              min="0"
              step="0.01"
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.order_total_price ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0.00"
              disabled={loading}
            />
            {errors.order_total_price && (
              <p className="mt-1 text-sm text-red-600">{errors.order_total_price}</p>
            )}
          </div>

          {/* Invoice Number */}
          <div>
            <label htmlFor="order_invoice_number" className="block text-sm font-medium text-gray-700 mb-2">
              Número de Factura *
            </label>
            <input
              type="text"
              id="order_invoice_number"
              name="order_invoice_number"
              value={formData.order_invoice_number || ''}
              onChange={handleChange}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.order_invoice_number ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="2025-001"
              disabled={loading}
            />
            {errors.order_invoice_number && (
              <p className="mt-1 text-sm text-red-600">{errors.order_invoice_number}</p>
            )}
          </div>

          {/* Order Notes */}
          <div className="md:col-span-2">
            <label htmlFor="order_notes" className="block text-sm font-medium text-gray-700 mb-2">
              Notas del Pedido
            </label>
            <textarea
              id="order_notes"
              name="order_notes"
              value={formData.order_notes || ''}
              onChange={handleChange}
              rows={4}
              maxLength={500}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none ${
                errors.order_notes ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Instrucciones especiales, preferencias de entrega, etc."
              disabled={loading}
            />
            {errors.order_notes && (
              <p className="mt-1 text-sm text-red-600">{errors.order_notes}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              {(formData.order_notes || '').length}/500 caracteres
            </p>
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
                  Guardar Cambios
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderEditModal;