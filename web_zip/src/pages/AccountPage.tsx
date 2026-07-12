import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, MapPin, FileText, Package, LogOut, Edit2, Save, X } from 'lucide-react';
import { Button } from '../componets/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../componets/ui/card';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';
import { supabase } from '../lib/supabaseClient';

interface Order {
  id: string;
  order_id: string;
  order_date: string;
  delivery_date: string;
  status: string;
  total_amount: number;
}

export const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, customer, loading, signOut, updateCustomer } = useCustomerAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'address' | 'billing' | 'orders'>('profile');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [editForm, setEditForm] = useState({
    customer_name: '',
    customer_lastname: '',
    customer_phone: '',
    customer_street: '',
    customer_street_number: '',
    customer_interior_number: '',
    customer_colonia: '',
    customer_delegacion: '',
    customer_postal_code: '',
    customer_delivery_instructions: '',
    billing_name: '',
    rfc: '',
    billing_postal_code: '',
    billing_neighborhood: '',
    billing_street: '',
    billing_exterior_number: '',
    billing_interior_number: '',
    billing_state: '',
    billing_municipality: '',
    tax_regime: ''
  });

  useEffect(() => {
    if (!loading && !currentUser) {
      navigate('/login');
    }
  }, [currentUser, loading, navigate]);

  useEffect(() => {
    if (customer) {
      setEditForm({
        customer_name: customer.customer_name,
        customer_lastname: customer.customer_lastname,
        customer_phone: customer.customer_phone,
        customer_street: customer.customer_street,
        customer_street_number: customer.customer_street_number,
        customer_interior_number: customer.customer_interior_number,
        customer_colonia: customer.customer_colonia,
        customer_delegacion: customer.customer_delegacion,
        customer_postal_code: customer.customer_postal_code,
        customer_delivery_instructions: customer.customer_delivery_instructions,
        billing_name: customer.billing_name,
        rfc: customer.rfc,
        billing_postal_code: customer.billing_postal_code,
        billing_neighborhood: customer.billing_neighborhood,
        billing_street: customer.billing_street,
        billing_exterior_number: customer.billing_exterior_number,
        billing_interior_number: customer.billing_interior_number,
        billing_state: customer.billing_state,
        billing_municipality: customer.billing_municipality,
        tax_regime: customer.tax_regime
      });
    }
  }, [customer]);

  useEffect(() => {
    if (activeTab === 'orders' && customer) {
      loadOrders();
    }
  }, [activeTab, customer]);

  const loadOrders = async () => {
    if (!customer) return;

    setLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_id, order_date, delivery_date, status, total_amount')
        .eq('customer_id', customer.customer_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCustomer(editForm);
      setEditing(false);
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading || !customer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  const renderProfileTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Información Personal</h3>
        {!editing ? (
          <Button onClick={() => setEditing(true)} className="bg-[#bfd730] text-black hover:bg-[#bfd730]/80">
            <Edit2 className="w-4 h-4 mr-2" />
            Editar
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving} className="bg-green-600 text-white hover:bg-green-700">
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
            <Button onClick={() => {setEditing(false); setEditForm(prev => ({...prev}));}} className="bg-gray-200 text-gray-700 hover:bg-gray-300">
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
            <input
              type="text"
              value={editForm.customer_name}
              onChange={(e) => setEditForm({...editForm, customer_name: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Apellido</label>
            <input
              type="text"
              value={editForm.customer_lastname}
              onChange={(e) => setEditForm({...editForm, customer_lastname: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
            <input
              type="tel"
              value={editForm.customer_phone}
              onChange={(e) => setEditForm({...editForm, customer_phone: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <span className="text-sm text-gray-500">Nombre Completo</span>
            <p className="font-medium">{customer.customer_name} {customer.customer_lastname}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Correo Electrónico</span>
            <p className="font-medium">{customer.customer_email}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Teléfono</span>
            <p className="font-medium">{customer.country_code} {customer.customer_phone}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">ID de Cliente</span>
            <p className="font-medium">{customer.customer_id}</p>
          </div>
        </div>
      )}
    </div>
  );

  const renderAddressTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Dirección de Entrega</h3>
        {!editing ? (
          <Button onClick={() => setEditing(true)} className="bg-[#bfd730] text-black hover:bg-[#bfd730]/80">
            <Edit2 className="w-4 h-4 mr-2" />
            Editar
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving} className="bg-green-600 text-white hover:bg-green-700">
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
            <Button onClick={() => setEditing(false)} className="bg-gray-200 text-gray-700 hover:bg-gray-300">
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Calle</label>
            <input
              type="text"
              value={editForm.customer_street}
              onChange={(e) => setEditForm({...editForm, customer_street: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Número Exterior</label>
            <input
              type="text"
              value={editForm.customer_street_number}
              onChange={(e) => setEditForm({...editForm, customer_street_number: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Número Interior</label>
            <input
              type="text"
              value={editForm.customer_interior_number}
              onChange={(e) => setEditForm({...editForm, customer_interior_number: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Colonia</label>
            <input
              type="text"
              value={editForm.customer_colonia}
              onChange={(e) => setEditForm({...editForm, customer_colonia: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Delegación/Municipio</label>
            <input
              type="text"
              value={editForm.customer_delegacion}
              onChange={(e) => setEditForm({...editForm, customer_delegacion: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Código Postal</label>
            <input
              type="text"
              value={editForm.customer_postal_code}
              onChange={(e) => setEditForm({...editForm, customer_postal_code: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Instrucciones de Entrega</label>
            <textarea
              value={editForm.customer_delivery_instructions}
              onChange={(e) => setEditForm({...editForm, customer_delivery_instructions: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
              rows={3}
            />
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 p-4 rounded-md">
          <p className="font-medium">
            {customer.customer_street} {customer.customer_street_number}
            {customer.customer_interior_number && `, Int. ${customer.customer_interior_number}`}
          </p>
          <p>{customer.customer_colonia}</p>
          <p>{customer.customer_delegacion}, {customer.customer_postal_code}</p>
          {customer.customer_delivery_instructions && (
            <p className="mt-2 text-sm text-gray-600">
              <span className="font-medium">Instrucciones:</span> {customer.customer_delivery_instructions}
            </p>
          )}
        </div>
      )}
    </div>
  );

  const renderBillingTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Información de Facturación</h3>
        {!editing ? (
          <Button onClick={() => setEditing(true)} className="bg-[#bfd730] text-black hover:bg-[#bfd730]/80">
            <Edit2 className="w-4 h-4 mr-2" />
            Editar
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving} className="bg-green-600 text-white hover:bg-green-700">
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
            <Button onClick={() => setEditing(false)} className="bg-gray-200 text-gray-700 hover:bg-gray-300">
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Razón Social</label>
            <input
              type="text"
              value={editForm.billing_name}
              onChange={(e) => setEditForm({...editForm, billing_name: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">RFC</label>
            <input
              type="text"
              value={editForm.rfc}
              onChange={(e) => setEditForm({...editForm, rfc: e.target.value.toUpperCase()})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
              maxLength={13}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Régimen Fiscal</label>
            <input
              type="text"
              value={editForm.tax_regime}
              onChange={(e) => setEditForm({...editForm, tax_regime: e.target.value})}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      ) : (
        <>
          {customer.rfc ? (
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-500">Razón Social</span>
                <p className="font-medium">{customer.billing_name || 'No especificada'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">RFC</span>
                <p className="font-medium">{customer.rfc}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Régimen Fiscal</span>
                <p className="font-medium">{customer.tax_regime || 'No especificado'}</p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 p-4 rounded-md text-center">
              <p className="text-gray-600">No has configurado información de facturación</p>
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderOrdersTab = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Historial de Pedidos</h3>

      {loadingOrders ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        </div>
      ) : orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold">Pedido #{order.order_id}</p>
                    <p className="text-sm text-gray-500">
                      Fecha: {new Date(order.order_date).toLocaleDateString('es-MX')}
                    </p>
                    <p className="text-sm text-gray-500">
                      Entrega: {new Date(order.delivery_date).toLocaleDateString('es-MX')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-lg">${order.total_amount?.toFixed(2)}</p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      order.status === 'Completado' ? 'bg-green-100 text-green-800' :
                      order.status === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="bg-gray-50 p-8 rounded-md text-center">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-600">Aún no tienes pedidos</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mi Cuenta</h1>
            <p className="text-gray-600">Gestiona tu información y pedidos</p>
          </div>
          <Button onClick={handleSignOut} className="bg-gray-200 text-gray-700 hover:bg-gray-300">
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="md:col-span-1">
            <Card>
              <CardContent className="p-4">
                <nav className="space-y-2">
                  <button
                    onClick={() => {setActiveTab('profile'); setEditing(false);}}
                    className={`w-full flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'profile' ? 'bg-[#bfd730] text-black' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <User className="w-5 h-5" />
                    <span>Perfil</span>
                  </button>
                  <button
                    onClick={() => {setActiveTab('address'); setEditing(false);}}
                    className={`w-full flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'address' ? 'bg-[#bfd730] text-black' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <MapPin className="w-5 h-5" />
                    <span>Dirección</span>
                  </button>
                  <button
                    onClick={() => {setActiveTab('billing'); setEditing(false);}}
                    className={`w-full flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'billing' ? 'bg-[#bfd730] text-black' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <FileText className="w-5 h-5" />
                    <span>Facturación</span>
                  </button>
                  <button
                    onClick={() => {setActiveTab('orders'); setEditing(false);}}
                    className={`w-full flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'orders' ? 'bg-[#bfd730] text-black' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Package className="w-5 h-5" />
                    <span>Pedidos</span>
                  </button>
                </nav>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-3">
            <Card>
              <CardContent className="p-6">
                {activeTab === 'profile' && renderProfileTab()}
                {activeTab === 'address' && renderAddressTab()}
                {activeTab === 'billing' && renderBillingTab()}
                {activeTab === 'orders' && renderOrdersTab()}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
