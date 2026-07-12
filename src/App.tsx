import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { CustomerAuthProvider } from './customer/contexts/CustomerAuthContext';
import { CartProvider } from './customer/contexts/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import ProtectedRouteWithPermission from './components/ProtectedRouteWithPermission';
import { ProtectedCustomerRoute } from './customer/components/ProtectedCustomerRoute';
import Layout from './components/layout/Layout';
import { CustomerHomePage } from './customer/pages/CustomerHomePage';
import CustomerLoginPage from './customer/pages/CustomerLoginPage';
import CustomerSignupPage from './customer/pages/CustomerSignupPage';
import CustomerAccountPage from './customer/pages/CustomerAccountPage';
import CustomerCheckoutPage from './customer/pages/CustomerCheckoutPage';
import CustomerForgotPasswordPage from './customer/pages/CustomerForgotPasswordPage';
import CustomerOrderPage from './customer/pages/CustomerOrderPage';
import CustomerCartPage from './customer/pages/CustomerCartPage';
import CustomerBlogPostPage from './customer/pages/CustomerBlogPostPage';
import LandingPage from './pages/LandingPage';
import Pedidos from './pages/Pedidos';
import Clientes from './pages/Clientes';
import Menus from './pages/Menus';
import Cocina from './pages/Cocina';
import Envios from './pages/Envios';
import Semana from './pages/Semana';
import Planes from './pages/Planes';
import Contabilidad from './pages/Contabilidad';
import Admin from './pages/Admin';
import Ingredientes from './pages/menus/Ingredientes';
import Recetas from './pages/menus/Recetas';
import MenuSemanal from './pages/menus/MenuSemanal';
import Contenedores from './pages/menus/Contenedores';
import Procesos from './pages/menus/Procesos';
import MenuForm from './components/weeklyMenus/MenuForm';
import MenuView from './components/weeklyMenus/MenuView';
import RecipeForm from './pages/menus/RecipeForm';
import RecipeView from './pages/menus/RecipeView';
import ListaIngredientes from './pages/menus/ingredientes/ListaIngredientes';
import CategoriasIngredientes from './pages/menus/ingredientes/CategoriasIngredientes';
import Proveedores from './pages/menus/ingredientes/Proveedores';
import IngredientForm from './pages/menus/ingredientes/IngredientForm';
import NuevoProveedor from './pages/menus/ingredientes/NuevoProveedor';
import EditarProveedor from './pages/menus/ingredientes/EditarProveedor';
import PlanesAlimenticios from './pages/productos/PlanesAlimenticios';
import EnviosProductos from './pages/productos/EnviosProductos';
import Proteinas from './pages/productos/Proteinas';
import ListaCocina from './pages/cocina/ListaCocina';
import ListaCompras from './pages/cocina/ListaCompras';
import Prep from './pages/cocina/Prep';
import Alergias from './pages/cocina/Alergias';
import CompraContenedores from './pages/cocina/CompraContenedores';
import ListaEntregas from './pages/envios/ListaEntregas';
import DeliveryTracking from './pages/envios/DeliveryTracking';
import Rutas from './pages/envios/Rutas';
import Etiquetas from './pages/envios/Etiquetas';
import EtiquetasOld from './pages/envios/EtiquetasOld';
import RutasHolaEntregas from './pages/envios/RutasHolaEntregas';
import EtiquetasHolaEntregas from './pages/envios/EtiquetasHolaEntregas';
import ZonasEntrega from './pages/envios/ZonasEntrega';
import Repartidores from './pages/envios/Repartidores';
import RepartidoresHolaEntregas from './pages/envios/RepartidoresHolaEntregas';
import NuevoPedido from './pages/NuevoPedido';
import NuevoCliente from './pages/NuevoCliente';
import EditarPedido from './pages/EditarPedido';
import EditarCliente from './pages/EditarCliente';
import Impuestos from './pages/productos/Impuestos';
import Descuentos from './pages/productos/Descuentos';
import Cupones from './pages/productos/Cupones';
import ForcePasswordChange from './pages/ForcePasswordChange';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AuthCallback from './pages/AuthCallback';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import Ingresos from './pages/contabilidad/Ingresos';
import Gastos from './pages/contabilidad/Gastos';
import Reportes from './pages/contabilidad/Reportes';
import Conceptos from './pages/contabilidad/gastos/Conceptos';
import AgregarGasto from './pages/contabilidad/gastos/AgregarGasto';
import EditarGasto from './pages/contabilidad/gastos/EditarGasto';
import CuentasBancarias from './pages/contabilidad/CuentasBancarias';
import CrearTicket from './pages/contabilidad/ingresos/CrearTicket';
import EditarTicket from './pages/contabilidad/ingresos/EditarTicket';
import IngresosSimples from './pages/contabilidad/ingresos/IngresosSimples';
import BankAccountDetail from './pages/BankAccountDetail';
import PrintPreview from './pages/cocina/PrintPreview';
import GroceryPrintPreview from './pages/cocina/GroceryPrintPreview';
import AllergiesPrintPreview from './pages/cocina/AllergiesPrintPreview';
import PrepPrintPreview from './pages/cocina/PrepPrintPreview';
import Website from './pages/Website';
import WooCommerce from './pages/WooCommerce';
import Importaciones from './pages/woocommerce/Importaciones';
import FacturasEmail from './pages/contabilidad/FacturasEmail';
import CfdiGlobal from './pages/contabilidad/CfdiGlobal';
import RecuperarCfdi from './pages/contabilidad/RecuperarCfdi';
import MercadoPagoExpenses from './pages/contabilidad/MercadoPagoExpenses';
import GmailOAuthCallback from './pages/GmailOAuthCallback';
import Nomina from './pages/nomina/Nomina';
import Periodos from './pages/nomina/Periodos';
import TimbradoNomina from './pages/nomina/TimbradoNomina';
import Incidencias from './pages/nomina/Incidencias';
import EmpleadosNomina from './pages/nomina/EmpleadosNomina';
import Emisiones from './pages/nomina/Emisiones';
import CalculoIMSS from './pages/nomina/CalculoIMSS';
import CRM from './pages/CRM';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public routes - NO auth provider */}
        <Route path="/politica-de-privacidad" element={<PrivacyPolicy />} />
        <Route path="/terminos-y-condiciones" element={<TermsAndConditions />} />

        {/* Admin auth routes - ONLY admin auth provider */}
        <Route path="/auth" element={
          <AuthProvider>
            <AuthCallback />
          </AuthProvider>
        } />
        <Route path="/force-password-change" element={
          <AuthProvider>
            <ForcePasswordChange />
          </AuthProvider>
        } />
        <Route path="/forgot-password" element={
          <AuthProvider>
            <ForgotPassword />
          </AuthProvider>
        } />
        <Route path="/reset-password" element={
          <AuthProvider>
            <ResetPassword />
          </AuthProvider>
        } />

        {/* Gmail OAuth callback - runs in popup window */}
        <Route path="/auth/gmail/callback" element={<GmailOAuthCallback />} />

        {/* Customer shop routes - ONLY customer auth provider */}
        <Route
          path="/shop/*"
          element={
            <CustomerAuthProvider>
              <CartProvider>
                <Routes>
                  <Route path="/" element={<CustomerHomePage />} />
                  <Route path="/login" element={<CustomerLoginPage />} />
                  <Route path="/signup" element={<CustomerSignupPage />} />
                  <Route path="/forgot-password" element={<CustomerForgotPasswordPage />} />
                  <Route
                    path="/account"
                    element={
                      <ProtectedCustomerRoute>
                        <CustomerAccountPage />
                      </ProtectedCustomerRoute>
                    }
                  />
                  <Route
                    path="/order"
                    element={
                      <ProtectedCustomerRoute>
                        <CustomerOrderPage />
                      </ProtectedCustomerRoute>
                    }
                  />
                  <Route
                    path="/cart"
                    element={<CustomerCartPage />}
                  />
                  <Route path="/blog/:slug" element={<CustomerBlogPostPage />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedCustomerRoute>
                        <CustomerCheckoutPage />
                      </ProtectedCustomerRoute>
                    }
                  />
                  <Route path="*" element={<CustomerHomePage />} />
                </Routes>
              </CartProvider>
            </CustomerAuthProvider>
          }
        />

        {/* Admin print preview routes - with admin auth */}
        <Route
          path="/cocina/print-preview/:weekId"
          element={
            <AuthProvider>
              <ProtectedRoute>
                <PrintPreview />
              </ProtectedRoute>
            </AuthProvider>
          }
        />

          {/* Grocery list print preview route */}
          <Route
            path="/cocina/lista-compras/print/:weekId"
            element={
              <AuthProvider>
                <ProtectedRoute>
                  <GroceryPrintPreview />
                </ProtectedRoute>
              </AuthProvider>
            }
          />

          {/* Allergies print preview route */}
          <Route
            path="/cocina/alergias/print/:weekId"
            element={
              <AuthProvider>
                <ProtectedRoute>
                  <AllergiesPrintPreview />
                </ProtectedRoute>
              </AuthProvider>
            }
          />

          {/* Prep list print preview route */}
          <Route
            path="/cocina/prep/print/:weekId"
            element={
              <AuthProvider>
                <ProtectedRoute>
                  <PrepPrintPreview />
                </ProtectedRoute>
              </AuthProvider>
            }
          />

          {/* Admin routes - with admin auth provider */}
          <Route
            path="/"
            element={
              <AuthProvider>
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              </AuthProvider>
            }
          >
            <Route index element={<LandingPage />} />
            <Route path="pedidos" element={
              <ProtectedRouteWithPermission permission="orders_view">
                <Pedidos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="pedidos/nuevo" element={
              <ProtectedRouteWithPermission permission="orders_create">
                <NuevoPedido />
              </ProtectedRouteWithPermission>
            } />
            <Route path="pedidos/editar/:id" element={
              <ProtectedRouteWithPermission permission="orders_edit">
                <EditarPedido />
              </ProtectedRouteWithPermission>
            } />
            <Route path="clientes" element={
              <ProtectedRouteWithPermission permission="customers_view">
                <Clientes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="clientes/nuevo" element={
              <ProtectedRouteWithPermission permission="customers_create">
                <NuevoCliente />
              </ProtectedRouteWithPermission>
            } />
            <Route path="clientes/editar/:id" element={
              <ProtectedRouteWithPermission permission="customers_edit">
                <EditarCliente />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <Menus />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <Ingredientes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/lista" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <ListaIngredientes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/categorias" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <CategoriasIngredientes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/proveedores" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <Proveedores />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/lista/nuevo" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <IngredientForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/lista/editar/:id" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <IngredientForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/proveedores/nuevo" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <NuevoProveedor />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/ingredientes/proveedores/editar/:id" element={
              <ProtectedRouteWithPermission permission="ingredients_manage">
                <EditarProveedor />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/recetas" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <Recetas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/recetas/nuevo" element={
              <ProtectedRouteWithPermission permission="menus_manage">
                <RecipeForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/recetas/editar/:id" element={
              <ProtectedRouteWithPermission permission="menus_manage">
                <RecipeForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/recetas/ver/:id" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <RecipeView />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/menu-semanal" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <MenuSemanal />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/menu-semanal/nuevo" element={
              <ProtectedRouteWithPermission permission="menus_manage">
                <MenuForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/menu-semanal/editar/:id" element={
              <ProtectedRouteWithPermission permission="menus_manage">
                <MenuForm />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/menu-semanal/ver/:menuId" element={
              <ProtectedRouteWithPermission permission="menus_view">
                <MenuView />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/contenedores" element={
              <ProtectedRouteWithPermission permission="menus_manage">
                <Contenedores />
              </ProtectedRouteWithPermission>
            } />
            <Route path="menus/procesos" element={
              <ProtectedRouteWithPermission permission="kitchen_manage">
                <Procesos />
              </ProtectedRouteWithPermission>
            } />

            <Route path="cocina" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <Cocina />
              </ProtectedRouteWithPermission>
            } />
            <Route path="cocina/lista-cocina" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <ListaCocina />
              </ProtectedRouteWithPermission>
            } />
            <Route path="cocina/lista-compras" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <ListaCompras />
              </ProtectedRouteWithPermission>
            } />
            <Route path="cocina/prep" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <Prep />
              </ProtectedRouteWithPermission>
            } />
            <Route path="cocina/alergias" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <Alergias />
              </ProtectedRouteWithPermission>
            } />
            <Route path="cocina/compra-contenedores" element={
              <ProtectedRouteWithPermission permission="kitchen_view">
                <CompraContenedores />
              </ProtectedRouteWithPermission>
            } />

            <Route path="envios" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <Envios />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/lista-entregas" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <ListaEntregas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/delivery-tracking" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <DeliveryTracking />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/repartidores" element={
              <ProtectedRouteWithPermission permission="delivery_manage">
                <Repartidores />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/rutas" element={
              <ProtectedRouteWithPermission permission="delivery_manage">
                <Rutas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/etiquetas" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <Etiquetas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/etiquetas-old" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <EtiquetasOld />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/repartidores-hola-entregas" element={
              <ProtectedRouteWithPermission permission="delivery_manage">
                <RepartidoresHolaEntregas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/rutas-hola-entregas" element={
              <ProtectedRouteWithPermission permission="delivery_manage">
                <RutasHolaEntregas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/etiquetas-hola-entregas" element={
              <ProtectedRouteWithPermission permission="delivery_view">
                <EtiquetasHolaEntregas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="envios/zonas-entrega" element={
              <ProtectedRouteWithPermission permission="delivery_manage">
                <ZonasEntrega />
              </ProtectedRouteWithPermission>
            } />
            <Route path="semana" element={
              <ProtectedRouteWithPermission permission="weeks_view">
                <Semana />
              </ProtectedRouteWithPermission>
            } />
            <Route path="planes" element={
              <ProtectedRouteWithPermission permission="products_view">
                <Planes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/planes-alimenticios" element={
              <ProtectedRouteWithPermission permission="products_manage">
                <PlanesAlimenticios />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/envios" element={
              <ProtectedRouteWithPermission permission="products_manage">
                <EnviosProductos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/proteinas" element={
              <ProtectedRouteWithPermission permission="products_manage">
                <Proteinas />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/impuestos" element={
              <ProtectedRouteWithPermission permission="products_manage">
                <Impuestos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/descuentos" element={
              <ProtectedRouteWithPermission permission="products_manage">
                <Descuentos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="productos/cupones" element={
              <ProtectedRouteWithPermission permission="coupons_manage">
                <Cupones />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <Contabilidad />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/reportes" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <Reportes />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/ingresos" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <Ingresos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <Gastos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/agregar" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <AgregarGasto />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/editar/:id" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <EditarGasto />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/proveedores" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <Proveedores />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/proveedores/nuevo" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <NuevoProveedor />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/proveedores/editar/:id" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <EditarProveedor />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/gastos/conceptos" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <Conceptos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/cuentas-bancarias" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <CuentasBancarias />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/cuentas-bancarias/:accountId" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <BankAccountDetail />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/ingresos/crear" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <CrearTicket />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/ingresos/editar/:id" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <EditarTicket />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/ingresos/ingresos-simples" element={
              <ProtectedRouteWithPermission permission="accounting_view">
                <IngresosSimples />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/facturas-email" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <FacturasEmail />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/cfdi-global" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <CfdiGlobal />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/recuperar-cfdi" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <RecuperarCfdi />
              </ProtectedRouteWithPermission>
            } />
            <Route path="contabilidad/mercado-pago-gastos" element={
              <ProtectedRouteWithPermission permission="accounting_manage">
                <MercadoPagoExpenses />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <Nomina />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/empleados" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <EmpleadosNomina />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/periodos" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <Periodos />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/incidencias" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <Incidencias />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/timbrado" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <TimbradoNomina />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/calculo-imss" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <CalculoIMSS />
              </ProtectedRouteWithPermission>
            } />
            <Route path="nomina/emisiones" element={
              <ProtectedRouteWithPermission permission="payroll_manage">
                <Emisiones />
              </ProtectedRouteWithPermission>
            } />
            <Route path="website" element={
              <ProtectedRouteWithPermission permission="website_view">
                <Website />
              </ProtectedRouteWithPermission>
            } />
            <Route path="admin" element={
              <ProtectedRouteWithPermission permission="admin_users">
                <Admin />
              </ProtectedRouteWithPermission>
            } />
            <Route path="crm" element={
              <ProtectedRouteWithPermission permission="crm_view">
                <CRM />
              </ProtectedRouteWithPermission>
            } />
            <Route path="woocommerce" element={
              <ProtectedRouteWithPermission permission="admin_users">
                <Navigate to="/woocommerce/importaciones" replace />
              </ProtectedRouteWithPermission>
            } />
            <Route path="woocommerce/importaciones" element={
              <ProtectedRouteWithPermission permission="admin_users">
                <Importaciones />
              </ProtectedRouteWithPermission>
            } />
            <Route path="woocommerce/configuracion" element={
              <ProtectedRouteWithPermission permission="admin_users">
                <WooCommerce />
              </ProtectedRouteWithPermission>
            } />
          </Route>

          {/* Catch-all route for 404s */}
          <Route
            path="*"
            element={
              <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    Página no encontrada
                  </h2>
                  <p className="text-gray-600 mb-6">
                    La página que buscas no existe o ha sido movida.
                  </p>
                  <button
                    onClick={() => (window.location.href = '/')}
                    className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
                  >
                    Ir al inicio
                  </button>
                </div>
              </div>
            }
          />
        </Routes>
      </Router>
  );
}

export default App;
