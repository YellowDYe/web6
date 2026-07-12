import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, FileText, User, Mail, Calculator, CreditCard } from 'lucide-react';
import { Invoice, UpdateInvoiceData } from '../../../types/invoice';
import { BankAccount } from '../../../types/bankAccount';
import { invoiceService } from '../../../services/invoiceService';
import { bankAccountService } from '../../../services/bankAccountService';
import BankAccountSelector from '../../../components/bankAccounts/BankAccountSelector';

const EditarTicket: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [originalInvoice, setOriginalInvoice] = useState<Invoice | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] = useState<BankAccount | null>(null);
  const [originalBankAccount, setOriginalBankAccount] = useState<BankAccount | null>(null);
  const [formData, setFormData] = useState<UpdateInvoiceData>({
    customer_name: '',
    customer_email: '',
    invoice_summary: '',
    invoice_status: 'draft',
    payment_date: null
  });
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load invoice data on component mount
  useEffect(() => {
    if (id) {
      loadInvoiceData(id);
    }
  }, [id]);

  const loadInvoiceData = async (invoiceId: string) => {
    try {
      setDataLoading(true);
      setError(null);

      const invoice = await invoiceService.getInvoiceById(invoiceId);
      if (!invoice) {
        setError('Ticket de venta no encontrado');
        return;
      }

      setOriginalInvoice(invoice);
      setFormData({
        customer_name: invoice.customer_name,
        customer_email: invoice.customer_email,
        invoice_summary: invoice.invoice_summary,
        invoice_status: invoice.invoice_status,
        payment_date: invoice.payment_date
      });

      // Load bank account if specified in invoice
      if (invoice.bank_account_id) {
        try {
          const bankAccount = await bankAccountService.getAccountByAccountId(invoice.bank_account_id);
          if (bankAccount) {
            setSelectedBankAccount(bankAccount);
            setOriginalBankAccount(bankAccount);
          }
        } catch (bankError) {
          console.warn('Failed to load bank account from invoice:', bankError);
        }
      } else {
        // Load default bank account if none specified
        try {
          const bankAccounts = await bankAccountService.getAccounts();
          if (bankAccounts.length > 0) {
            setSelectedBankAccount(bankAccounts[0]);
            setOriginalBankAccount(null); // No original account
          }
        } catch (bankError) {
          console.warn('Failed to load default bank accounts:', bankError);
        }
      }

    } catch (err) {
      console.error('Error loading invoice data:', err);
      setError('Error al cargar los datos del ticket');
    } finally {
      setDataLoading(false);
    }
  };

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

    if (!selectedBankAccount) {
      newErrors.bank_account = 'Debe seleccionar una cuenta bancaria';
    }

    // Validate payment_date if invoice is paid
    if (formData.invoice_status === 'paid') {
      if (!formData.payment_date) {
        newErrors.payment_date = 'La fecha de pago es requerida para facturas pagadas';
      } else {
        const paymentDate = new Date(formData.payment_date);
        const invoiceDate = new Date(originalInvoice?.invoice_date || '');
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        if (paymentDate > today) {
          newErrors.payment_date = 'La fecha de pago no puede ser en el futuro';
        } else if (originalInvoice && paymentDate < invoiceDate) {
          newErrors.payment_date = 'La fecha de pago no puede ser anterior a la fecha de factura';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !originalInvoice || !selectedBankAccount) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Update invoice with new data including bank account
      const updateData: UpdateInvoiceData = {
        ...formData,
        bank_account_id: selectedBankAccount.account_id
      };

      // Note: Bank account balance is now calculated dynamically from movements
      await invoiceService.updateInvoice(originalInvoice.id, updateData);
      
      navigate('/contabilidad/ingresos');
    } catch (err) {
      console.error('Error updating invoice:', err);
      setError(`Error al actualizar el ticket: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando datos del ticket...</span>
        </div>
      </div>
    );
  }

  if (!originalInvoice) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Ticket no encontrado</h2>
          <p className="text-gray-600 mb-4">El ticket que intentas editar no existe o no se pudo cargar.</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Ingresos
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
              aria-label="Volver a Ingresos"
              title="Volver a Ingresos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Editar Ticket de Venta
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Modificar ticket {originalInvoice.invoice_number}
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
            {/* Invoice Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-600" />
                Información del Ticket
              </h2>
              
              {/* Invoice Details Display */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Número de Ticket
                  </label>
                  <p className="text-lg font-semibold text-gray-900 font-mono">
                    {originalInvoice.invoice_number}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha
                  </label>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatDate(originalInvoice.invoice_date)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total
                  </label>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(originalInvoice.total_amount)}
                  </p>
                </div>
              </div>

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
                      value={formData.customer_name || ''}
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
                      value={formData.customer_email || ''}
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

            {/* Bank Account and Status Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <CreditCard className="w-5 h-5 mr-2 text-primary-600" />
                Cuenta Bancaria y Estado
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Bank Account Selection */}
                <div>
                  <BankAccountSelector
                    selectedAccount={selectedBankAccount}
                    onAccountSelect={handleBankAccountSelect}
                    error={errors.bank_account}
                    disabled={loading}
                    required={true}
                  />
                  {originalBankAccount && selectedBankAccount && originalBankAccount.id !== selectedBankAccount.id && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-xs text-yellow-800">
                        <strong>Cambio de cuenta:</strong> Los fondos se transferirán de "{originalBankAccount.account_name}" a "{selectedBankAccount.account_name}"
                      </p>
                    </div>
                  )}
                  {!originalBankAccount && selectedBankAccount && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs text-blue-800">
                        <strong>Nueva asignación:</strong> Se agregará {formatCurrency(originalInvoice.total_amount)} a "{selectedBankAccount.account_name}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Invoice Status */}
                <div>
                  <label htmlFor="invoice_status" className="block text-sm font-medium text-gray-700 mb-2">
                    Estado del Ticket *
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

              {/* Payment Date (shown only when status is paid) */}
              {formData.invoice_status === 'paid' && (
                <div className="mt-6">
                  <label htmlFor="payment_date" className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha de Pago *
                  </label>
                  <input
                    type="date"
                    id="payment_date"
                    name="payment_date"
                    value={formData.payment_date || ''}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                      errors.payment_date ? 'border-red-500' : 'border-gray-300'
                    }`}
                    disabled={loading}
                    max={new Date().toISOString().split('T')[0]}
                  />
                  {errors.payment_date && (
                    <p className="mt-1 text-sm text-red-600">{errors.payment_date}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Esta fecha se usa para todos los cálculos contables y el saldo de cuenta bancaria
                  </p>
                </div>
              )}
            </div>

            {/* Invoice Summary Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Calculator className="w-5 h-5 mr-2 text-primary-600" />
                Resumen del Ticket
              </h2>
              
              <div>
                <label htmlFor="invoice_summary" className="block text-sm font-medium text-gray-700 mb-2">
                  Resumen del Ticket *
                </label>
                <textarea
                  id="invoice_summary"
                  name="invoice_summary"
                  value={formData.invoice_summary || ''}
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
            </div>

            {/* Financial Summary */}
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Resumen Financiero
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Subtotal</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(originalInvoice.subtotal)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Envío</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(originalInvoice.delivery_option_price)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">IVA</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(originalInvoice.tax_amount)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Total</p>
                  <p className="text-xl font-bold text-primary-600">
                    {formatCurrency(originalInvoice.total_amount)}
                  </p>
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
                    Actualizando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Actualizar Ticket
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

export default EditarTicket;