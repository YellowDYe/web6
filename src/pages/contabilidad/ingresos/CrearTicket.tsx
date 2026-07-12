import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, FileText, User, Mail, Calculator, CreditCard } from 'lucide-react';
import { CreateInvoiceData } from '../../../types/invoice';
import { BankAccount } from '../../../types/bankAccount';
import { invoiceService } from '../../../services/invoiceService';
import { bankAccountService } from '../../../services/bankAccountService';
import BankAccountSelector from '../../../components/bankAccounts/BankAccountSelector';

const CrearTicket: React.FC = () => {
  const navigate = useNavigate();
  
  const [selectedBankAccount, setSelectedBankAccount] = useState<BankAccount | null>(null);
  const [formData, setFormData] = useState<CreateInvoiceData>({
    order_id: '', // Will be auto-generated
    customer_name: '',
    customer_email: '',
    invoice_summary: '',
    invoice_status: 'draft',
    subtotal: 0,
    delivery_option_price: 0,
    tax_amount: 0,
    total_amount: 0
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load default bank account on component mount
  useEffect(() => {
    loadDefaultBankAccount();
  }, []);

  const loadDefaultBankAccount = async () => {
    try {
      const bankAccounts = await bankAccountService.getAccounts();
      if (bankAccounts.length > 0) {
        setSelectedBankAccount(bankAccounts[0]);
      }
    } catch (err) {
      console.warn('Failed to load default bank account:', err);
    }
  };

  // Calculate tax amount when subtotal or delivery price changes
  useEffect(() => {
    const calculateTaxAndTotal = () => {
      const subtotal = (formData.subtotal || 0) + (formData.delivery_option_price || 0);
      const taxAmount = subtotal * 0.16; // 16% IVA
      const totalAmount = subtotal + taxAmount;
      
      setFormData(prev => ({
        ...prev,
        tax_amount: Number(taxAmount.toFixed(2)),
        total_amount: Number(totalAmount.toFixed(2))
      }));
    };

    calculateTaxAndTotal();
  }, [formData.subtotal, formData.delivery_option_price]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.customer_name?.trim()) {
      newErrors.customer_name = 'El nombre del cliente es requerido';
    }

    if (!formData.customer_email?.trim()) {
      newErrors.customer_email = 'El email del cliente es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customer_email)) {
      newErrors.customer_email = 'El formato del email no es válido';
    }

    if (!formData.invoice_summary?.trim()) {
      newErrors.invoice_summary = 'El resumen del ticket es requerido';
    }

    if (!formData.subtotal || formData.subtotal <= 0) {
      newErrors.subtotal = 'El subtotal debe ser mayor a 0';
    }

    if (!selectedBankAccount) {
      newErrors.bank_account = 'Debe seleccionar una cuenta bancaria';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !selectedBankAccount) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Generate a temporary order ID for the invoice
      const tempOrderId = `MANUAL-${Date.now()}`;
      
      const invoiceData: CreateInvoiceData = {
        ...formData,
        order_id: tempOrderId,
        bank_account_id: selectedBankAccount.account_id
      };

      // Create invoice with explicit financial values
      const initialStatus = formData.invoice_status as 'draft' | 'paid' | 'cancelled';
      const newInvoice = await invoiceService.createInvoice(invoiceData, [], null, 0, initialStatus);
      
      // Note: Bank account balance is now calculated dynamically from movements
      
      navigate('/contabilidad/ingresos');
    } catch (err) {
      console.error('Error creating invoice:', err);
      setError(`Error al crear el ticket: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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

  const handleBankAccountSelect = (account: BankAccount | null) => {
    setSelectedBankAccount(account);
    
    if (account && errors.bank_account) {
      setErrors(prev => ({
        ...prev,
        bank_account: ''
      }));
    }
  };

  const handleBackClick = () => {
    navigate('/contabilidad/ingresos');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Ingresos"
              title="Volver a Ingresos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Crear Ticket de Venta
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Generar un nuevo ticket de venta manual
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
            {/* Customer Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <User className="w-5 h-5 mr-2 text-primary-600" />
                Información del Cliente
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Customer Name */}
                <div>
                  <label htmlFor="customer_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre del Cliente *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      id="customer_name"
                      name="customer_name"
                      value={formData.customer_name}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.customer_name ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Nombre completo del cliente"
                      disabled={loading}
                    />
                  </div>
                  {errors.customer_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_name}</p>
                  )}
                </div>

                {/* Customer Email */}
                <div>
                  <label htmlFor="customer_email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email del Cliente *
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
                      placeholder="email@cliente.com"
                      disabled={loading}
                    />
                  </div>
                  {errors.customer_email && (
                    <p className="mt-1 text-sm text-red-600">{errors.customer_email}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Financial Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Calculator className="w-5 h-5 mr-2 text-primary-600" />
                Información Financiera
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Subtotal */}
                <div>
                  <label htmlFor="subtotal" className="block text-sm font-medium text-gray-700 mb-2">
                    Subtotal (MXN) *
                  </label>
                  <input
                    type="number"
                    id="subtotal"
                    name="subtotal"
                    value={formData.subtotal || 0}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.subtotal ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="0.00"
                    disabled={loading}
                  />
                  {errors.subtotal && (
                    <p className="mt-1 text-sm text-red-600">{errors.subtotal}</p>
                  )}
                </div>

                {/* Delivery Price */}
                <div>
                  <label htmlFor="delivery_option_price" className="block text-sm font-medium text-gray-700 mb-2">
                    Costo de Envío (MXN)
                  </label>
                  <input
                    type="number"
                    id="delivery_option_price"
                    name="delivery_option_price"
                    value={formData.delivery_option_price || 0}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    placeholder="0.00"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Calculated Fields Display */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-gray-600 mb-1">IVA (16%)</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(formData.tax_amount || 0)}
                  </p>
                </div>
                <div className="bg-primary-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-primary-600 mb-1">Total</p>
                  <p className="text-xl font-bold text-primary-900">
                    {formatCurrency(formData.total_amount || 0)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <BankAccountSelector
                    selectedAccount={selectedBankAccount}
                    onAccountSelect={handleBankAccountSelect}
                    error={errors.bank_account}
                    disabled={loading}
                    required={true}
                  />
                </div>
              </div>
            </div>

            {/* Invoice Details Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-600" />
                Detalles del Ticket
              </h2>
              
              <div className="grid grid-cols-1 gap-6">
                {/* Invoice Summary */}
                <div>
                  <label htmlFor="invoice_summary" className="block text-sm font-medium text-gray-700 mb-2">
                    Resumen del Ticket *
                  </label>
                  <textarea
                    id="invoice_summary"
                    name="invoice_summary"
                    value={formData.invoice_summary}
                    onChange={handleChange}
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none ${
                      errors.invoice_summary ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Descripción detallada de los productos/servicios incluidos en el ticket"
                    disabled={loading}
                  />
                  {errors.invoice_summary && (
                    <p className="mt-1 text-sm text-red-600">{errors.invoice_summary}</p>
                  )}
                </div>

                {/* Invoice Status */}
                <div>
                  <label htmlFor="invoice_status" className="block text-sm font-medium text-gray-700 mb-2">
                    Estado del Ticket
                  </label>
                  <select
                    id="invoice_status"
                    name="invoice_status"
                    value={formData.invoice_status || 'draft'}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    disabled={loading}
                  >
                    <option value="draft">Borrador</option>
                    <option value="paid">Pagado</option>
                    <option value="cancelled">Cancelado</option>
                  </select>
                </div>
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
                    Creando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Crear Ticket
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

export default CrearTicket;