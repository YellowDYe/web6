import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Loader2, AlertCircle, Tag } from 'lucide-react';
import { Coupon, CreateCouponData, UpdateCouponData } from '../../types/coupon';
import { couponService } from '../../services/couponService';
import CouponForm from '../../components/coupons/CouponForm';
import CouponList from '../../components/coupons/CouponList';
import DeleteConfirmDialog from '../../components/coupons/DeleteConfirmDialog';

const Cupones: React.FC = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await couponService.getAllCoupons();
      setCoupons(data);
    } catch (err) {
      console.error('Error loading coupons:', err);
      setError('Error al cargar los cupones. Por favor, intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCoupon = async (couponData: CreateCouponData) => {
    try {
      setOperationLoading(true);
      await couponService.createCoupon(couponData);
      await loadCoupons();
      setIsFormOpen(false);
      setEditingCoupon(null);
    } catch (err) {
      console.error('Error creating coupon:', err);
      throw err;
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateCoupon = async (couponData: CreateCouponData) => {
    if (!editingCoupon) return;

    try {
      setOperationLoading(true);
      await couponService.updateCoupon(editingCoupon.id, couponData as UpdateCouponData);
      await loadCoupons();
      setIsFormOpen(false);
      setEditingCoupon(null);
    } catch (err) {
      console.error('Error updating coupon:', err);
      throw err;
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteCoupon = async () => {
    if (!couponToDelete) return;

    try {
      setOperationLoading(true);
      await couponService.deleteCoupon(couponToDelete.id);
      await loadCoupons();
      setIsDeleteDialogOpen(false);
      setCouponToDelete(null);
    } catch (err) {
      console.error('Error deleting coupon:', err);
      setError('Error al eliminar el cupón. Por favor, intenta de nuevo.');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleEditClick = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (coupon: Coupon) => {
    setCouponToDelete(coupon);
    setIsDeleteDialogOpen(true);
  };

  const handleNewCoupon = () => {
    setEditingCoupon(null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCoupon(null);
  };

  const handleCancelDelete = () => {
    setIsDeleteDialogOpen(false);
    setCouponToDelete(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/planes')}
              className="p-2 hover:bg-white rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-600" />
            </button>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Tag className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Cupones</h1>
                <p className="text-gray-500">Gestiona los cupones de descuento</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleNewCoupon}
            className="flex items-center space-x-2 bg-purple-600 text-white px-6 py-3 rounded-xl hover:bg-purple-700 transition-all shadow-lg hover:shadow-xl"
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">Nuevo Cupón</span>
          </button>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
            </div>
          ) : (
            <CouponList
              coupons={coupons}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              loading={loading}
            />
          )}
        </div>
      </div>

      <CouponForm
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        onSubmit={editingCoupon ? handleUpdateCoupon : handleCreateCoupon}
        editingCoupon={editingCoupon}
        loading={operationLoading}
      />

      <DeleteConfirmDialog
        isOpen={isDeleteDialogOpen}
        coupon={couponToDelete}
        onConfirm={handleDeleteCoupon}
        onCancel={handleCancelDelete}
        loading={operationLoading}
      />
    </div>
  );
};

export default Cupones;
