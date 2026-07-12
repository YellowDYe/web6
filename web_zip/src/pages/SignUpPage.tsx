import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, FileText, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import { Button } from '../componets/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../componets/ui/card';
import { customerAuthService, SignUpData } from '../lib/customerAuthService';

const STEPS = [
  { id: 1, title: 'Autenticación', description: 'Crea tu cuenta' },
  { id: 2, title: 'Información Personal', description: 'Cuéntanos sobre ti' },
  { id: 3, title: 'Dirección de Entrega', description: 'Dónde te enviamos tus pedidos' },
  { id: 4, title: 'Facturación', description: 'Información fiscal (opcional)' }
];

export const SignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailChecked, setEmailChecked] = useState(false);
  const [prePopulated, setPrePopulated] = useState(false);

  const [formData, setFormData] = useState<SignUpData>({
    email: '',
    password: '',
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
    customer_restrictions: [],
    country_code: '+52',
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

  const [confirmPassword, setConfirmPassword] = useState('');

  const handleInputChange = (field: keyof SignUpData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleEmailCheck = async () => {
    if (!formData.email || !formData.email.includes('@')) {
      setError('Por favor ingresa un correo válido');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await customerAuthService.checkEmailExists(formData.email);

      if (result.has_auth) {
        setError('Este correo ya tiene una cuenta. Por favor inicia sesión o recupera tu contraseña.');
        setLoading(false);
        return;
      }

      setEmailChecked(true);

      if (result.email_exists && result.customer_data) {
        setPrePopulated(true);
        setFormData(prev => ({
          ...prev,
          customer_name: result.customer_data!.customer_name || '',
          customer_lastname: result.customer_data!.customer_lastname || '',
          customer_phone: result.customer_data!.customer_phone || '',
          customer_street: result.customer_data!.customer_street || '',
          customer_street_number: result.customer_data!.customer_street_number || '',
          customer_interior_number: result.customer_data!.customer_interior_number || '',
          customer_colonia: result.customer_data!.customer_colonia || '',
          customer_delegacion: result.customer_data!.customer_delegacion || '',
          customer_postal_code: result.customer_data!.customer_postal_code || '',
          customer_delivery_instructions: result.customer_data!.customer_delivery_instructions || '',
          country_code: result.customer_data!.country_code || '+52',
          billing_name: result.customer_data!.billing_name || '',
          rfc: result.customer_data!.rfc || '',
          billing_postal_code: result.customer_data!.billing_postal_code || '',
          billing_neighborhood: result.customer_data!.billing_neighborhood || '',
          billing_street: result.customer_data!.billing_street || '',
          billing_exterior_number: result.customer_data!.billing_exterior_number || '',
          billing_interior_number: result.customer_data!.billing_interior_number || '',
          billing_state: result.customer_data!.billing_state || '',
          billing_municipality: result.customer_data!.billing_municipality || '',
          tax_regime: result.customer_data!.tax_regime || ''
        }));
      }
    } catch (err) {
      setError('Error al verificar el correo. Intenta de nuevo.');
    }

    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const { error } = await customerAuthService.signInWithGoogle();

    if (error) {
      setError(error);
      setLoading(false);
    }
  };

  const validateStep = (step: number): boolean => {
    setError('');

    switch (step) {
      case 1:
        if (!formData.email || !formData.email.includes('@')) {
          setError('Por favor ingresa un correo válido');
          return false;
        }
        if (!emailChecked) {
          setError('Por favor verifica tu correo primero');
          return false;
        }
        if (!formData.password || formData.password.length < 6) {
          setError('La contraseña debe tener al menos 6 caracteres');
          return false;
        }
        if (formData.password !== confirmPassword) {
          setError('Las contraseñas no coinciden');
          return false;
        }
        return true;

      case 2:
        if (!formData.customer_name.trim()) {
          setError('Por favor ingresa tu nombre');
          return false;
        }
        if (!formData.customer_lastname.trim()) {
          setError('Por favor ingresa tu apellido');
          return false;
        }
        if (!formData.customer_phone.trim()) {
          setError('Por favor ingresa tu teléfono');
          return false;
        }
        return true;

      case 3:
        if (!formData.customer_street.trim()) {
          setError('Por favor ingresa tu calle');
          return false;
        }
        if (!formData.customer_street_number.trim()) {
          setError('Por favor ingresa tu número exterior');
          return false;
        }
        if (!formData.customer_colonia.trim()) {
          setError('Por favor ingresa tu colonia');
          return false;
        }
        if (!formData.customer_delegacion.trim()) {
          setError('Por favor ingresa tu delegación/municipio');
          return false;
        }
        if (!formData.customer_postal_code.trim()) {
          setError('Por favor ingresa tu código postal');
          return false;
        }
        return true;

      case 4:
        return true;

      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep(currentStep)) return;

    setLoading(true);
    setError('');

    try {
      const { user, customer, error: signUpError } = await customerAuthService.signUp(formData);

      if (signUpError) {
        setError(signUpError);
        setLoading(false);
        return;
      }

      if (user) {
        navigate('/verify-email-notice');
      }
    } catch (err: any) {
      setError(err.message || 'Error al crear la cuenta');
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {STEPS.map((step, index) => (
        <React.Fragment key={step.id}>
          <div className="flex flex-col items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                currentStep > step.id
                  ? 'bg-green-500 text-white'
                  : currentStep === step.id
                  ? 'bg-[#bfd730] text-black'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {currentStep > step.id ? <CheckCircle className="w-6 h-6" /> : step.id}
            </div>
            <div className="hidden md:block text-xs mt-2 text-center max-w-[100px]">
              <div className="font-medium">{step.title}</div>
            </div>
          </div>
          {index < STEPS.length - 1 && (
            <div
              className={`h-1 w-12 md:w-20 mx-2 transition-all ${
                currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-4">
      {prePopulated && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
          <p className="text-sm text-blue-800">
            Encontramos tu información en nuestro sistema. Hemos pre-llenado tus datos, por favor verif

ícalos.
          </p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => {
                handleInputChange('email', e.target.value);
                setEmailChecked(false);
              }}
              disabled={emailChecked}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
              placeholder="tu@email.com"
            />
          </div>
          {!emailChecked && (
            <Button
              type="button"
              onClick={handleEmailCheck}
              disabled={loading}
              className="bg-[#bfd730] hover:bg-[#bfd730]/80 text-black"
            >
              Verificar
            </Button>
          )}
        </div>
      </div>

      {emailChecked && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md"
                placeholder="Mínimo 6 caracteres"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Contraseña</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md"
                placeholder="Repite tu contraseña"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                {showConfirmPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">o</span>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continuar con Google
          </Button>
        </>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <User className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={formData.customer_name}
            onChange={(e) => handleInputChange('customer_name', e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
            placeholder="Tu nombre"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Apellido</label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <User className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={formData.customer_lastname}
            onChange={(e) => handleInputChange('customer_lastname', e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
            placeholder="Tu apellido"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
        <div className="flex gap-2">
          <select
            value={formData.country_code}
            onChange={(e) => handleInputChange('country_code', e.target.value)}
            className="block w-24 px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="+52">🇲🇽 +52</option>
            <option value="+1">🇺🇸 +1</option>
            <option value="+34">🇪🇸 +34</option>
          </select>
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Phone className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="tel"
              value={formData.customer_phone}
              onChange={(e) => handleInputChange('customer_phone', e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
              placeholder="55 1234 5678"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Calle</label>
          <input
            type="text"
            value={formData.customer_street}
            onChange={(e) => handleInputChange('customer_street', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Nombre de la calle"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Número Exterior</label>
          <input
            type="text"
            value={formData.customer_street_number}
            onChange={(e) => handleInputChange('customer_street_number', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="123"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Número Interior (Opcional)</label>
          <input
            type="text"
            value={formData.customer_interior_number}
            onChange={(e) => handleInputChange('customer_interior_number', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Apt 4B"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Colonia</label>
          <input
            type="text"
            value={formData.customer_colonia}
            onChange={(e) => handleInputChange('customer_colonia', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Nombre de la colonia"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Delegación/Municipio</label>
          <input
            type="text"
            value={formData.customer_delegacion}
            onChange={(e) => handleInputChange('customer_delegacion', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Delegación"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Código Postal</label>
          <input
            type="text"
            value={formData.customer_postal_code}
            onChange={(e) => handleInputChange('customer_postal_code', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="12345"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Instrucciones de Entrega (Opcional)</label>
          <textarea
            value={formData.customer_delivery_instructions}
            onChange={(e) => handleInputChange('customer_delivery_instructions', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Referencias adicionales para encontrar tu domicilio..."
            rows={3}
          />
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-4">
      <div className="bg-gray-50 border border-gray-200 rounded-md p-4 mb-4">
        <p className="text-sm text-gray-700">
          Esta información es opcional y solo necesaria si requieres factura para tus pedidos.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Razón Social</label>
        <input
          type="text"
          value={formData.billing_name}
          onChange={(e) => handleInputChange('billing_name', e.target.value)}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md"
          placeholder="Nombre o razón social"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">RFC</label>
        <input
          type="text"
          value={formData.rfc}
          onChange={(e) => handleInputChange('rfc', e.target.value.toUpperCase())}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md"
          placeholder="XAXX010101000"
          maxLength={13}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Régimen Fiscal</label>
        <select
          value={formData.tax_regime}
          onChange={(e) => handleInputChange('tax_regime', e.target.value)}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md"
        >
          <option value="">Selecciona un régimen</option>
          <option value="601">601 - General de Ley Personas Morales</option>
          <option value="603">603 - Personas Morales con Fines no Lucrativos</option>
          <option value="605">605 - Sueldos y Salarios e Ingresos Asimilados a Salarios</option>
          <option value="606">606 - Arrendamiento</option>
          <option value="608">608 - Demás ingresos</option>
          <option value="610">610 - Residentes en el Extranjero sin Establecimiento Permanente en México</option>
          <option value="611">611 - Ingresos por Dividendos (socios y accionistas)</option>
          <option value="612">612 - Personas Físicas con Actividades Empresariales y Profesionales</option>
          <option value="614">614 - Ingresos por intereses</option>
          <option value="616">616 - Sin obligaciones fiscales</option>
          <option value="620">620 - Sociedades Cooperativas de Producción que optan por diferir sus ingresos</option>
          <option value="621">621 - Incorporación Fiscal</option>
          <option value="622">622 - Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras</option>
          <option value="623">623 - Opcional para Grupos de Sociedades</option>
          <option value="624">624 - Coordinados</option>
          <option value="628">628 - Hidrocarburos</option>
          <option value="607">607 - Régimen de Enajenación o Adquisición de Bienes</option>
          <option value="629">629 - De los Regímenes Fiscales Preferentes y de las Empresas Multinacionales</option>
          <option value="630">630 - Enajenación de acciones en bolsa de valores</option>
          <option value="615">615 - Régimen de los ingresos por obtención de premios</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Calle Fiscal</label>
          <input
            type="text"
            value={formData.billing_street}
            onChange={(e) => handleInputChange('billing_street', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Calle"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Núm. Exterior</label>
          <input
            type="text"
            value={formData.billing_exterior_number}
            onChange={(e) => handleInputChange('billing_exterior_number', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="123"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Núm. Interior</label>
          <input
            type="text"
            value={formData.billing_interior_number}
            onChange={(e) => handleInputChange('billing_interior_number', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Opcional"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Colonia Fiscal</label>
          <input
            type="text"
            value={formData.billing_neighborhood}
            onChange={(e) => handleInputChange('billing_neighborhood', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Colonia"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
          <input
            type="text"
            value={formData.billing_state}
            onChange={(e) => handleInputChange('billing_state', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Estado"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Municipio</label>
          <input
            type="text"
            value={formData.billing_municipality}
            onChange={(e) => handleInputChange('billing_municipality', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Municipio"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">C.P. Fiscal</label>
          <input
            type="text"
            value={formData.billing_postal_code}
            onChange={(e) => handleInputChange('billing_postal_code', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="12345"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <img className="mx-auto h-16 w-auto mb-4" src="/logo-h-rojo.png" alt="Hola Dieta" />
          <h2 className="text-3xl font-bold text-gray-900">Crear Cuenta</h2>
          <p className="mt-2 text-sm text-gray-600">
            ¿Ya tienes cuenta?{' '}
            <button
              onClick={() => navigate('/login')}
              className="font-medium text-[#bfd730] hover:text-[#bfd730]/80"
            >
              Inicia sesión
            </button>
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">{STEPS[currentStep - 1].description}</CardTitle>
          </CardHeader>
          <CardContent>
            {renderStepIndicator()}

            <form onSubmit={currentStep === 4 ? handleSubmit : (e) => { e.preventDefault(); nextStep(); }}>
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 4 && renderStep4()}

              {error && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <div className="flex gap-4 mt-6">
                {currentStep > 1 && (
                  <Button
                    type="button"
                    onClick={prevStep}
                    disabled={loading}
                    className="flex-1 bg-gray-200 text-gray-700 hover:bg-gray-300"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Anterior
                  </Button>
                )}

                {currentStep < 4 ? (
                  <Button
                    type="submit"
                    disabled={loading || (currentStep === 1 && !emailChecked)}
                    className="flex-1 bg-[#bfd730] text-black hover:bg-[#bfd730]/80"
                  >
                    Siguiente
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-[#bfd730] text-black hover:bg-[#bfd730]/80"
                  >
                    {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
