import React from 'react';
import { Calendar, FileText, Receipt, TrendingUp, TrendingDown, User, Building, ArrowLeftRight } from 'lucide-react';
import { BankAccountMovement } from '../../types/bankAccountMovement';
import { formatDateWithoutTimezone } from '../../utils/dateFormatting';

interface BankAccountMovementListProps {
  movements: BankAccountMovement[];
  loading?: boolean;
}

const BankAccountMovementList: React.FC<BankAccountMovementListProps> = ({
  movements,
  loading = false
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getMovementIcon = (movement: BankAccountMovement) => {
    if (movement.source_type === 'transfer') {
      return ArrowLeftRight;
    }
    return movement.type === 'income' ? TrendingUp : TrendingDown;
  };

  const getMovementColor = (movement: BankAccountMovement) => {
    if (movement.source_type === 'transfer') {
      return movement.type === 'income'
        ? 'text-green-600 bg-green-50'
        : 'text-amber-600 bg-amber-50';
    }
    return movement.type === 'income'
      ? 'text-success-600 bg-success-50'
      : 'text-red-600 bg-red-50';
  };

  const getAmountColor = (amount: number) => {
    return amount >= 0 ? 'text-success-600' : 'text-red-600';
  };

  const getTypeLabel = (type: string) => {
    return type === 'income' ? 'Ingreso' : 'Gasto';
  };

  if (loading) {
    return (
      <div className="animate-pulse">
        {[...Array(10)].map((_, index) => (
          <div key={index} className="border-b border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 flex-1">
                <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
              <div className="w-20 h-6 bg-gray-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (movements.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <FileText className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No hay movimientos
        </h3>
        <p className="text-gray-600">
          No se encontraron movimientos para los criterios seleccionados
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Desktop Header */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
        <div className="grid grid-cols-14 gap-3 px-6 py-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">
          <div className="col-span-2">Fecha</div>
          <div className="col-span-3">Descripción</div>
          <div className="col-span-2">Tipo</div>
          <div className="col-span-2">Cliente/Proveedor</div>
          <div className="col-span-2">ID Transacción</div>
          <div className="col-span-1 text-right">Monto</div>
          <div className="col-span-2 text-right">Saldo</div>
        </div>
      </div>

      {/* Movement List */}
      <div className="divide-y divide-gray-100">
        {movements.map((movement) => {
          const Icon = getMovementIcon(movement);
          const isTransfer = movement.source_type === 'transfer';

          return (
            <div
              key={movement.id}
              className="p-6 hover:bg-gray-50 transition-colors duration-200"
            >
              {/* Mobile Layout */}
              <div className="lg:hidden">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${getMovementColor(movement)}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                        isTransfer
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {movement.source_id}
                      </span>
                      {isTransfer && (
                        <span className="ml-2 text-xs font-medium px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                          Transferencia
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${getAmountColor(movement.amount)}`}>
                      {formatCurrency(movement.amount)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {getTypeLabel(movement.type)}
                    </p>
                  </div>
                </div>

                <div className="mb-3">
                  <h3 className="text-base font-medium text-gray-900 mb-1 line-clamp-2">
                    {movement.description}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-3 h-3 mr-1" />
                      <span>{formatDateWithoutTimezone(movement.date)}</span>
                    </div>
                    {movement.balance_after_movement !== undefined && (
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Saldo después:</p>
                        <p className={`text-sm font-semibold ${
                          movement.balance_after_movement >= 0 ? 'text-gray-900' : 'text-red-600'
                        }`}>
                          {formatCurrency(movement.balance_after_movement)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Desktop Layout */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-14 gap-3 items-center">
                  {/* Date Column */}
                  <div className="col-span-2">
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-4 h-4 mr-2" />
                      <span>{formatDateWithoutTimezone(movement.date)}</span>
                    </div>
                  </div>

                  {/* Description Column */}
                  <div className="col-span-3">
                    <p className="text-sm text-gray-900 line-clamp-2" title={movement.description}>
                      {movement.description}
                    </p>
                  </div>

                  {/* Type Column */}
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      <div className={`p-1.5 rounded-lg ${getMovementColor(movement)}`}>
                        <Icon className="w-3 h-3" />
                      </div>
                      {isTransfer ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Transferencia
                        </span>
                      ) : (
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          movement.type === 'income'
                            ? 'bg-success-100 text-success-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {getTypeLabel(movement.type)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Customer/Supplier Column */}
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      {movement.type === 'income' ? (
                        <User className="w-3 h-3 text-gray-400" />
                      ) : (
                        <Building className="w-3 h-3 text-gray-400" />
                      )}
                      <span className="text-sm text-gray-900 truncate">
                        {movement.customer_supplier_name || 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* Transaction ID Column */}
                  <div className="col-span-2">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      isTransfer
                        ? 'text-amber-700 bg-amber-50'
                        : 'text-primary-600 bg-primary-50'
                    }`}>
                      {movement.source_id}
                    </span>
                  </div>

                  {/* Amount Column */}
                  <div className="col-span-1 text-right">
                    <p className={`text-lg font-bold ${getAmountColor(movement.amount)}`}>
                      {formatCurrency(movement.amount)}
                    </p>
                  </div>

                  {/* Balance After Movement Column */}
                  <div className="col-span-2 text-right">
                    {movement.balance_after_movement !== undefined ? (
                      <div>
                        <p className={`text-base font-semibold ${
                          movement.balance_after_movement >= 0 ? 'text-gray-900' : 'text-red-600'
                        }`}>
                          {formatCurrency(movement.balance_after_movement)}
                        </p>
                        <p className="text-xs text-gray-500">Saldo</p>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BankAccountMovementList;