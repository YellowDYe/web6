import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, User, Phone, Mail, AlertCircle, Info, Edit3 } from 'lucide-react';
import { DeliveryDriver, CreateDeliveryDriverData } from '../../types/deliveryDriver';

interface DriverFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDeliveryDriverData) => Promise<void>;
  editingDriver?: DeliveryDriver | null;
  loading?: boolean;
}

const DriverForm: React.FC<DriverFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingDriver,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateDeliveryDriverData>({
    driver_name: '',
    driver_phone: '',
    driver_email: '',
    is_active: true
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editConfirmed, setEditConfirmed] = useState(false);

  const isEditing = !!editingDriver;

  useEffect(() => {
    if (isOpen) {
      if (editingDriver) {
        setFormData({
          driver_name: editingDriver.driver_name,
          driver_phone: editingDriver.driver_phone,
          driver_email: editingDriver.driver_email,
          is_active: editingDriver.is_active
        });
      } else {
        setFormData({ driver_name: '', driver_phone: '', driver_email: '', is_active: true });
      }
      setErrors({});
      setEditConfirmed(false);
    }
  }, [isOpen, editingDriver]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.driver_name.trim()) {
      newErrors.driver_name = 'El nombre es requerido';
    }

    if (!formData.driver_phone.trim()) {
      newErrors.driver_phone = 'El teléfono es requerido';
    } else if (!/^\+?[\d\s\-\(\)]{7,20}$/.test(formData.driver_phone.trim())) {
      newErrors.driver_phone = 'Formato de teléfono no válido';
    }

    if (!formData.driver_email.trim()) {
      newErrors.driver_email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.driver_email.trim())) {
      newErrors.driver_email = 'Formato de email no válido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    await onSubmit({
      driver_name: formData.driver_name.trim(),
      driver_phone: formData.driver_phone.trim(),
      driver_email: formData.driver_email.trim(),
      is_active: formData.is_active
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  if (!isOpen) return null;

  const showEditWarning = isEditing && !editConfirmed;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            {isEditing ? (
              <div className="bg-blue-100 p-2 rounded-xl">
                <Edit3 className="w-5 h-5 text-blue-600" />
              </div>
            ) : (
              <div className="bg-primary-100 p-2 rounded-xl">
                <User className="w-5 h-5 text-primary-600" />
              </div>
            )}
            <h2 className="text-xl font-semibold text-gray-900 font-poppins">
              {isEditing ? 'Editar Carrier' : 'Nuevo Carrier'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          {showEditWarning ? (
            <div className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900 mb-1">
                      Editar requiere recrear el carrier en Shipday
                    </p>
                    <p className="text-sm text-amber-800">
                      Debido a las limitaciones de la API de Shipday, editar un carrier elimina el registro actual y crea uno nuevo. Esto le cerrará la sesión al repartidor en la app de Shipday.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Carrier actual</p>
                <p className="font-semibold text-gray-900">{editingDriver?.driver_name}</p>
                <p className="text-sm text-gray-600">{editingDriver?.driver_email}</p>
                <p className="text-sm text-gray-600">{editingDriver?.driver_phone}</p>
                {editingDriver?.shipday_carrier_id && (
                  <p className="text-xs text-gray-400 mt-1">Shipday ID: #{editingDriver.shipday_carrier_id}</p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => setEditConfirmed(true)}
                  className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-medium text-sm flex items-center justify-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  Continuar con edición
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {isEditing && (
                <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-800">
                    Al guardar, el carrier actual será eliminado de Shipday y se creará uno nuevo con los datos actualizados.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="driver_name" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre completo *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    id="driver_name"
                    name="driver_name"
                    value={formData.driver_name}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${errors.driver_name ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="Nombre completo del repartidor"
                    disabled={loading}
                  />
                </div>
                {errors.driver_name && <p className="mt-1 text-sm text-red-600">{errors.driver_name}</p>}
              </div>

              <div>
                <label htmlFor="driver_phone" className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="tel"
                    id="driver_phone"
                    name="driver_phone"
                    value={formData.driver_phone}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${errors.driver_phone ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="+52 55 1234 5678"
                    disabled={loading}
                  />
                </div>
                {errors.driver_phone && <p className="mt-1 text-sm text-red-600">{errors.driver_phone}</p>}
              </div>

              <div>
                <label htmlFor="driver_email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    id="driver_email"
                    name="driver_email"
                    value={formData.driver_email}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${errors.driver_email ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="repartidor@email.com"
                    disabled={loading}
                  />
                </div>
                {errors.driver_email && <p className="mt-1 text-sm text-red-600">{errors.driver_email}</p>}
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Repartidor activo
                  </label>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Los inactivos no aparecen en la asignación de rutas
                  </p>
                </div>
                <button
                  type="button"
                  id="is_active"
                  onClick={() => setFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
                  disabled={loading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 ${formData.is_active ? 'bg-success-600' : 'bg-gray-300'}`}
                  aria-pressed={formData.is_active}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.is_active ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>

              <div className="flex gap-3 pt-2">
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
                  className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isEditing ? 'Actualizando...' : 'Creando...'}
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {isEditing ? 'Actualizar Carrier' : 'Crear Carrier'}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverForm;
