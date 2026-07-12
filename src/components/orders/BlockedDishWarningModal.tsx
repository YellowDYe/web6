import React from 'react';
import { TriangleAlert as AlertTriangle, X, ArrowLeft, ChevronRight } from 'lucide-react';

export interface BlockedDishConflict {
  recipeName: string;
  dayOfWeek: string;
  mealType: string;
  familyMemberName?: string | null;
  weekName: string;
}

interface BlockedDishWarningModalProps {
  isOpen: boolean;
  conflicts: BlockedDishConflict[];
  onGoBack: () => void;
  onContinue: () => void;
  loading?: boolean;
}

const BlockedDishWarningModal: React.FC<BlockedDishWarningModalProps> = ({
  isOpen,
  conflicts,
  onGoBack,
  onContinue,
  loading = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[80] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Platillos con restricciones bloqueadas</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {conflicts.length === 1
                  ? '1 platillo seleccionado contiene un ingrediente bloqueado'
                  : `${conflicts.length} platillos seleccionados contienen ingredientes bloqueados`}
              </p>
            </div>
          </div>
          <button
            onClick={onGoBack}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">
            El cliente tiene restricciones marcadas como <span className="font-semibold text-red-600">Bloqueado</span> en
            los siguientes platillos. Estos platillos no deben incluirse en el pedido.
          </p>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {conflicts.map((conflict, index) => (
              <div
                key={index}
                className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{conflict.recipeName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {conflict.mealType} · {conflict.dayOfWeek} · {conflict.weekName}
                    {conflict.familyMemberName && (
                      <span className="ml-1 text-blue-600">· {conflict.familyMemberName}</span>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 px-6 pb-6">
          <button
            onClick={onGoBack}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Regresar y cambiar
          </button>
          <button
            onClick={onContinue}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-colors font-medium text-sm"
          >
            Continuar de todas formas
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default BlockedDishWarningModal;
