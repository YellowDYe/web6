import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../componets/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../componets/ui/card';
import { customerAuthService } from '../lib/customerAuthService';

export const VerifyEmailNotice: React.FC = () => {
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState('');

  const handleResend = async () => {
    setResending(true);
    setError('');

    const { error: resendError } = await customerAuthService.resendVerificationEmail();

    if (resendError) {
      setError('Error al reenviar el correo. Intenta de nuevo.');
    } else {
      setResent(true);
    }

    setResending(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <img className="mx-auto h-16 w-auto" src="/logo-h-rojo.png" alt="Hola Dieta" />
          <h2 className="mt-6 text-3xl font-bold text-gray-900">Verifica tu Correo</h2>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <div className="bg-[#bfd730]/20 p-4 rounded-full">
                <Mail className="h-12 w-12 text-[#bfd730]" />
              </div>
            </div>
            <CardTitle className="text-2xl text-center">Revisa tu correo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-600 text-center">
              Te hemos enviado un correo de verificación. Por favor, revisa tu bandeja de entrada y haz clic en el enlace para activar tu cuenta.
            </p>

            {resent && (
              <div className="flex items-center space-x-2 text-green-600 bg-green-50 p-3 rounded-md">
                <CheckCircle className="h-5 w-5 flex-shrink-0" />
                <span className="text-sm">Correo reenviado correctamente</span>
              </div>
            )}

            {error && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-700 mb-2">
                <strong>¿No recibiste el correo?</strong>
              </p>
              <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                <li>Revisa tu carpeta de spam o correo no deseado</li>
                <li>Asegúrate de que el correo es correcto</li>
                <li>Espera unos minutos y verifica de nuevo</li>
              </ul>
            </div>

            <Button
              onClick={handleResend}
              disabled={resending || resent}
              className="w-full bg-[#bfd730] text-black hover:bg-[#bfd730]/80"
            >
              {resending ? 'Reenviando...' : resent ? 'Correo Reenviado' : 'Reenviar Correo de Verificación'}
            </Button>

            <div className="text-center">
              <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900">
                Volver a iniciar sesión
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="text-center text-sm text-gray-500">
          <p>© 2025 Hola Dieta. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
};
