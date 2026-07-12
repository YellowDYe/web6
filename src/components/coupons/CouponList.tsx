import React from 'react';
import { Tag, Edit2, Trash2, Percent, DollarSign, Calendar, Users, Hash, AlertCircle } from 'lucide-react';
import { Coupon } from '../../types/coupon';

interface CouponListProps {
  coupons: Coupon[];
  onEdit: (coupon: Coupon) => void;
  onDelete: (coupon: Coupon) => void;
  loading?: boolean;
}

const CouponList: React.FC<CouponListProps> = ({ coupons, onEdit, onDelete, loading = false }) => {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Sin límite';
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const isExpired = (coupon: Coupon) => {
    if (!coupon.valid_until) return false;
    return new Date(coupon.valid_until) < new Date();
  };

  const isActive = (coupon: Coupon) => {
    if (!coupon.is_active) return false;
    const now = new Date();
    const validFrom = new Date(coupon.valid_from);
    const validUntil = coupon.valid_until ? new Date(coupon.valid_until) : null;

    if (now < validFrom) return false;
    if (validUntil && now > validUntil) return false;

    return true;
  };

  const getStatusBadge = (coupon: Coupon) => {
    if (!coupon.is_active) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          Inactivo
        </span>
      );
    }

    if (isExpired(coupon)) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          Expirado
        </span>
      );
    }

    if (isActive(coupon)) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Activo
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        Programado
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (coupons.length === 0) {
    return (
      <div className="text-center py-12">
        <Tag className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Sin cupones</h3>
        <p className="mt-1 text-sm text-gray-500">Comienza creando un nuevo cupón de descuento.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {coupons.map((coupon) => (
        <div
          key={coupon.id}
          className={`bg-white rounded-xl border-2 p-6 hover:shadow-lg transition-all ${
            isActive(coupon) ? 'border-purple-200' : 'border-gray-200'
          }`}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                isActive(coupon) ? 'bg-purple-100' : 'bg-gray-100'
              }`}>
                <Tag className={`w-5 h-5 ${
                  isActive(coupon) ? 'text-purple-600' : 'text-gray-400'
                }`} />
              </div>
              <div>
                <div className="font-bold text-lg text-gray-900 font-mono">{coupon.code}</div>
                {getStatusBadge(coupon)}
              </div>
            </div>
          </div>

          {coupon.description && (
            <p className="text-sm text-gray-600 mb-4 line-clamp-2">{coupon.description}</p>
          )}

          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500 flex items-center">
                {coupon.discount_type === 'percentage' ? (
                  <Percent className="w-4 h-4 mr-1" />
                ) : (
                  <DollarSign className="w-4 h-4 mr-1" />
                )}
                Descuento
              </span>
              <span className="font-semibold text-purple-600">
                {coupon.discount_type === 'percentage'
                  ? `${coupon.discount_value}%`
                  : `$${coupon.discount_value.toFixed(2)}`
                }
              </span>
            </div>

            {coupon.min_purchase_amount && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Compra mínima</span>
                <span className="font-medium">${coupon.min_purchase_amount.toFixed(2)}</span>
              </div>
            )}

            {coupon.max_discount_amount && coupon.discount_type === 'percentage' && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Descuento máximo</span>
                <span className="font-medium">${coupon.max_discount_amount.toFixed(2)}</span>
              </div>
            )}

            {coupon.usage_limit && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center">
                  <Hash className="w-4 h-4 mr-1" />
                  Límite total
                </span>
                <span className="font-medium">{coupon.usage_limit}</span>
              </div>
            )}

            {coupon.usage_limit_per_customer && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  Por cliente
                </span>
                <span className="font-medium">{coupon.usage_limit_per_customer}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-100">
              <span className="text-gray-500 flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                Vigencia
              </span>
              <span className="font-medium text-xs">
                {formatDate(coupon.valid_from)} - {formatDate(coupon.valid_until)}
              </span>
            </div>
          </div>

          {!isActive(coupon) && coupon.is_active && !isExpired(coupon) && (
            <div className="mb-4 p-2 bg-yellow-50 rounded-lg flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-yellow-800">
                Este cupón estará activo a partir del {formatDate(coupon.valid_from)}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <button
              onClick={() => onEdit(coupon)}
              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Editar"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(coupon)}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Eliminar"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CouponList;
