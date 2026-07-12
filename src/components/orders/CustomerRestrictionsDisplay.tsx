import React from 'react';
import { AlertCircle } from 'lucide-react';

interface CustomerRestrictionsDisplayProps {
  restrictionNames: string[];
  loading?: boolean;
}

const CustomerRestrictionsDisplay: React.FC<CustomerRestrictionsDisplayProps> = ({
  restrictionNames,
  loading = false
}) => {
  if (loading) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-amber-700">Cargando restricciones...</span>
        </div>
      </div>
    );
  }

  if (!restrictionNames || restrictionNames.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <div className="flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <span className="text-sm font-medium text-green-700">
            Sin restricciones alimentarias
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <div className="flex items-start space-x-2">
        <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-amber-800 mb-2">
            Restricciones del Cliente
          </h3>
          <div className="flex flex-wrap gap-2">
            {restrictionNames.map((restriction, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300"
              >
                {restriction}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerRestrictionsDisplay;
