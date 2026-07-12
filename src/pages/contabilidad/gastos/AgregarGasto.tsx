import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, Receipt, Calendar, Tag, Building, DollarSign, FileText, Upload, X, Calculator } from 'lucide-react';
import { CreateExpenseData } from '../../../types/expense';
import { ExpenseConcept } from '../../../types/expenseConcept';
import { Supplier } from '../../../types/supplier';
import { BankAccount } from '../../../types/bankAccount';
import { expenseService } from '../../../services/expenseService';
import { expenseConceptService } from '../../../services/expenseConceptService';
import { supplierService } from '../../../services/supplierService';
import { bankAccountService } from '../../../services/bankAccountService';
import ConceptSearchDropdown from '../../../components/expenses/ConceptSearchDropdown';
import SupplierSearchDropdown from '../../../components/expenses/SupplierSearchDropdown';
import BankAccountSelector from '../../../components/bankAccounts/BankAccountSelector';

const AgregarGasto: React.FC = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState<CreateExpenseData>({
    expense_name: '',
    expense_date: new Date().toISOString().split('T')[0], // Today's date
    expense_concept_id: '',
    supplier_id: '',
    expense_subtotal: 0,
    expense_isr: 0,
    expense_invoice: '',
    bank_account_id: ''
  });

  const [selectedConcept, setSelectedConcept] = useState<ExpenseConcept | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] = useState<BankAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingImage, setUploadingImage] = useState(false); // State for image upload

  // Add IVA as a separate state field
  const [ivaAmount, setIvaAmount] = useState<number>(0);
  
  // Only auto-calculate total
  const calculatedTotal = formData.expense_subtotal + formData.expense_isr + ivaAmount;

  // Update form data when concept is selected
  useEffect(() => {
    if (selectedConcept) {
      setFormData(prev => ({
        ...prev,
        expense_concept_id: selectedConcept.expense_concept_id
      }));
    }
  }, [selectedConcept]);

  // Update form data when bank account is selected
  useEffect(() => {
    if (selectedBankAccount) {
      setFormData(prev => ({
        ...prev,
        bank_account_id: selectedBankAccount.account_id
      }));
    }
  }, [selectedBankAccount]);

  const handleBackClick = () => {
    navigate('/contabilidad/gastos');
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.expense_name.trim()) {
      newErrors.expense_name = 'La descripción del gasto es requerida';
    }

    if (!formData.expense_date) {
      newErrors.expense_date = 'La fecha del gasto es requerida';
    } else {
      const selectedDate = new Date(formData.expense_date);
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today
      
      if (selectedDate > today) {
        newErrors.expense_date = 'La fecha del gasto no puede ser en el futuro';
      }
    }

    if (!formData.expense_concept_id) {
      newErrors.expense_concept_id = 'El concepto de gasto es requerido';
    }

    if (!formData.supplier_id) {
      newErrors.supplier_id = 'El proveedor es requerido';
    }

    if (!formData.bank_account_id) {
      newErrors.bank_account_id = 'La cuenta bancaria es requerida';
    }

    if (formData.expense_subtotal <= 0) {
      newErrors.expense_subtotal = 'El subtotal debe ser mayor a 0';
    }

    if (ivaAmount < 0) {
      newErrors.iva_amount = 'El IVA no puede ser negativo';
    }
    
    if (calculatedTotal <= 0) {
      newErrors.calculatedTotal = 'El total debe ser mayor a 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Include calculated total and IVA in the form data
      const finalFormData = {
        ...formData,
        expense_total: calculatedTotal,
        expense_iva: ivaAmount
      };
      
      await expenseService.createExpense(finalFormData);
      
      // Note: Bank account balance is now calculated dynamically from movements
      
      navigate('/contabilidad/gastos', {
        state: { refresh: true } // Indicate that the list should be refreshed
      });

    } catch (err) {
      console.error('Error saving expense:', err);
      setError('Error al guardar el gasto');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name === 'iva_amount') {
      const numericValue = parseFloat(value) || 0;
      setIvaAmount(numericValue);
    } else if (['expense_subtotal', 'expense_isr'].includes(name)) {
      const numericValue = parseFloat(value) || 0;
      setFormData(prev => ({
        ...prev,
        [name]: numericValue
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleFinancialFieldChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const numericValue = parseFloat(value) || 0;
    
    setFormData(prev => ({
      ...prev,
      [name]: numericValue
    }));
    
    // Clear field error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
    
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten archivos de imagen');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('El archivo no puede ser mayor a 5MB');
      return;
    }

    try {
      setUploadingImage(true);
      setError(null);

      // For now, we'll use a placeholder URL since we don't have file storage configured
      // In a real implementation, you would upload to Supabase Storage or another service
      const imageUrl = `https://via.placeholder.com/400x300?text=Factura+${Date.now()}`;
      
      setFormData(prev => ({
        ...prev,
        expense_invoice: imageUrl
      }));

      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (err) {
      console.error('Error uploading image:', err);
      setError('Error al subir la imagen');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setFormData(prev => ({
      ...prev,
      expense_invoice: ''
    }));
  };

  const handleConceptSelect = (concept: ExpenseConcept | null) => {
    setSelectedConcept(concept);
    setFormData(prev => ({
      ...prev,
      expense_concept_id: concept ? concept.expense_concept_id : ''
    }));
    
    // Clear concept error when a concept is selected
    if (concept && errors.expense_concept_id) {
      setErrors(prev => ({ ...prev, expense_concept_id: '' }));
    }
  };

  const handleSupplierSelect = (supplier: Supplier | null) => {
    setSelectedSupplier(supplier);
    setFormData(prev => ({
      ...prev,
      supplier_id: supplier ? supplier.supplier_id : ''
    }));
    
    // Clear supplier error when a supplier is selected
    if (supplier && errors.supplier_id) {
      setErrors(prev => ({ ...prev, supplier_id: '' }));
    }
  };

  const handleBankAccountSelect = (account: BankAccount | null) => {
    setSelectedBankAccount(account);
    setFormData(prev => ({
      ...prev,
      bank_account_id: account ? account.account_id : ''
    }));
    
    // Clear bank account error when an account is selected
    if (account && errors.bank_account_id) {
      setErrors(prev => ({ ...prev, bank_account_id: '' }));
    }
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
              aria-label="Volver a Lista de Gastos"
              title="Volver a Lista de Gastos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Agregar Gasto
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Registra un nuevo gasto en el sistema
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
            {/* Basic Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Receipt className="w-5 h-5 mr-2 text-primary-600" />
                Información del Gasto
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Expense Description */}
                <div>
                  <label htmlFor="expense_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Descripción del Gasto *
                  </label>
                  <textarea
                    id="expense_name"
                    name="expense_name"
                    value={formData.expense_name}
                    onChange={handleChange}
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none ${
                      errors.expense_name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Describe el gasto realizado (ej: Compra de ingredientes para la semana, Pago de servicios, etc.)"
                    disabled={loading}
                  />
                  {errors.expense_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.expense_name}</p>
                  )}
                </div>

                {/* Expense Date */}
                <div>
                  <label htmlFor="expense_date" className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha del Gasto *
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="date"
                      id="expense_date"
                      name="expense_date"
                      value={formData.expense_date}
                      onChange={handleChange}
                      max={new Date().toISOString().split('T')[0]} // Cannot be future date
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.expense_date ? 'border-red-500' : 'border-gray-300'
                      }`}
                      disabled={loading}
                    />
                  </div>
                  {errors.expense_date && (
                    <p className="mt-1 text-sm text-red-600">{errors.expense_date}</p>
                  )}
                </div>

                {/* Bank Account */}
                <div>
                  <BankAccountSelector
                    selectedAccount={selectedBankAccount}
                    onAccountSelect={handleBankAccountSelect}
                    error={errors.bank_account_id}
                    disabled={loading}
                    required={true}
                  />
                </div>
              </div>
            </div>

            {/* Classification Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Tag className="w-5 h-5 mr-2 text-primary-600" />
                Clasificación
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Expense Concept */}
                <div>
                  <ConceptSearchDropdown
                    selectedConcept={selectedConcept}
                    onConceptSelect={handleConceptSelect}
                    error={errors.expense_concept_id}
                    disabled={loading}
                    required={true}
                  />
                </div>

                {/* Supplier */}
                <div>
                  <SupplierSearchDropdown
                    selectedSupplier={selectedSupplier}
                    onSupplierSelect={handleSupplierSelect}
                    error={errors.supplier_id}
                    disabled={loading}
                    required={true}
                  />
                </div>
              </div>
            </div>

            {/* Financial Information Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-primary-600" />
                Información Financiera
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Subtotal */}
                <div>
                  <label htmlFor="expense_subtotal" className="block text-sm font-medium text-gray-700 mb-2">
                    Subtotal (MXN) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="number"
                      id="expense_subtotal"
                      name="expense_subtotal"
                      value={formData.expense_subtotal}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.expense_subtotal ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="0.00"
                      disabled={loading}
                    />
                  </div>
                  {errors.expense_subtotal && (
                    <p className="mt-1 text-sm text-red-600">{errors.expense_subtotal}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Monto base antes de impuestos
                  </p>
                </div>

                {/* ISR */}
                <div>
                  <label htmlFor="expense_isr" className="block text-sm font-medium text-gray-700 mb-2">
                    ISR (MXN)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="number"
                      id="expense_isr"
                      name="expense_isr"
                      value={formData.expense_isr}
                      onChange={handleChange} // Use handleChange for all form fields
                      step="0.01"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.expense_isr ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="0.00"
                      disabled={loading}
                    />
                  </div>
                  {errors.expense_isr && (
                    <p className="mt-1 text-sm text-red-600">{errors.expense_isr}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Impuesto Sobre la Renta (positivo o negativo para retención)
                  </p>
                </div>

                {/* IVA */}
                <div>
                  <label htmlFor="iva_amount" className="block text-sm font-medium text-gray-700 mb-2">
                    IVA (MXN)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="number"
                      id="iva_amount"
                      name="iva_amount"
                      value={ivaAmount}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.iva_amount ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="0.00"
                      disabled={loading}
                    />
                  </div>
                  {errors.iva_amount && (
                    <p className="mt-1 text-sm text-red-600">{errors.iva_amount}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Impuesto al Valor Agregado
                  </p>
                </div>

                {/* Total Calculated (Read-only) */}
                <div>
                  <label htmlFor="expense_total_calculated" className="block text-sm font-medium text-gray-700 mb-2">
                    Total* (MXN)
                  </label>
                  <div className="relative">
                    <Calculator className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="number"
                      id="expense_total_calculated"
                      name="expense_total_calculated"
                      value={calculatedTotal}
                      readOnly
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700 cursor-not-allowed text-lg font-semibold"
                      placeholder="0.00"
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    *Calculado automáticamente: Subtotal + ISR + IVA
                  </p>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="mt-6 bg-gray-50 rounded-xl p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                  <Calculator className="w-4 h-4 mr-2" />
                  Resumen Financiero
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">
                      {new Intl.NumberFormat('es-MX', {
                        style: 'currency',
                        currency: 'MXN'
                      }).format(formData.expense_subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">ISR:</span>
                    <span className="font-medium text-gray-900">
                      {new Intl.NumberFormat('es-MX', {
                        style: 'currency',
                        currency: 'MXN'
                      }).format(formData.expense_isr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">IVA:</span>
                    <span className="font-medium text-gray-900">
                      {new Intl.NumberFormat('es-MX', {
                        style: 'currency',
                        currency: 'MXN'
                      }).format(ivaAmount)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-300">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold text-gray-900">Total:</span>
                      <span className="text-xl font-bold text-gray-900 font-poppins">
                        {new Intl.NumberFormat('es-MX', {
                          style: 'currency',
                          currency: 'MXN'
                        }).format(calculatedTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice Upload Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-600" />
                Comprobante de Gasto
              </h2>
              
              {!formData.expense_invoice ? (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-gray-400 transition-colors">
                  <div className="flex flex-col items-center">
                    <div className="bg-gray-100 p-4 rounded-full mb-4">
                      <Upload className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Subir Factura o Comprobante
                    </h3>
                    <p className="text-gray-600 mb-4">
                      Sube una imagen de la factura o comprobante del gasto
                    </p>
                    <label htmlFor="expense_invoice" className="cursor-pointer">
                      <span className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors inline-flex items-center space-x-2">
                        <Upload className="w-5 h-5" />
                        <span>Seleccionar Archivo</span>
                      </span>
                      <input
                        type="file"
                        id="expense_invoice"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={loading || uploadingImage}
                      />
                    </label>
                    <p className="text-xs text-gray-500 mt-2">
                      Formatos soportados: JPG, PNG, GIF (máx. 5MB)
                    </p>
                  </div>
                  
                  {uploadingImage && (
                    <div className="mt-4 flex items-center justify-center space-x-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                      <span className="text-sm text-gray-600">Subiendo imagen...</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="bg-success-100 p-2 rounded-lg">
                        <FileText className="w-5 h-5 text-success-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">
                          Comprobante subido
                        </h4>
                        <p className="text-sm text-gray-600">
                          La imagen se ha cargado correctamente
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar imagen"
                      disabled={loading}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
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
                disabled={loading || uploadingImage}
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
                    Crear Gasto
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

export default AgregarGasto;