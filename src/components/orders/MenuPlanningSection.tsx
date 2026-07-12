import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { SelectedWeek } from '../../types/week';
import { MealPlan } from '../../types/mealPlan';
import { PendingOrderItem } from '../../types/orderMenu';
import { CustomerWithDetails } from '../../types/customer';
import MealPlanSelector from './MealPlanSelector';
import MenuPlanningGrid from './MenuPlanningGrid';
import FamilyMemberSelector from './FamilyMemberSelector';

interface MenuPlanningSectionProps {
  selectedWeeks: SelectedWeek[];
  activeWeek: SelectedWeek | null;
  selectedPlan: MealPlan | null;
  selectedCustomer: CustomerWithDetails | null;
  selectedFamilyMemberId: string | null;
  onPlanSelect: (plan: MealPlan | null) => void;
  onFamilyMemberSelect: (familyMemberId: string | null) => void;
  onAddToOrder: (item: PendingOrderItem) => void;
  onRemoveFromOrder: (tempId: string) => void;
  orderItems: PendingOrderItem[];
  errors: Record<string, string>;
  disabled?: boolean;
}

const MenuPlanningSection: React.FC<MenuPlanningSectionProps> = ({
  selectedWeeks,
  activeWeek,
  selectedPlan,
  selectedCustomer,
  selectedFamilyMemberId,
  onPlanSelect,
  onFamilyMemberSelect,
  onAddToOrder,
  onRemoveFromOrder,
  orderItems,
  errors,
  disabled = false
}) => {
  const [hasFamilyMembers, setHasFamilyMembers] = useState(false);

  const handleHasFamilyMembersChange = (hasMembers: boolean) => {
    setHasFamilyMembers(hasMembers);
    if (!hasMembers && selectedFamilyMemberId) {
      onFamilyMemberSelect(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="bg-accent-100 p-2 rounded-lg">
          <UtensilsCrossed className="w-5 h-5 text-accent-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 font-poppins">
          Planificación de Menú
        </h2>
      </div>

      {!activeWeek ? (
        <div className="text-center py-8">
          <p className="text-gray-600">
            {selectedWeeks.length === 0 
              ? 'Primero agrega semanas al pedido en la sección anterior'
              : 'Selecciona una semana de la sección anterior para planificar su menú'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Week Display, Family Member Selector (conditional), and Meal Plan Selector */}
          <div className={`grid grid-cols-1 ${hasFamilyMembers ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6`}>
            {/* Active Week Display */}
            <div className="border-2 border-success-500 bg-success-50 rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <div className="bg-success-500 p-2 rounded-lg">
                  <UtensilsCrossed className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-success-900">
                    Planificando: {activeWeek.week.week_name}
                  </h3>
                  <p className="text-sm text-success-700">
                    Menú: {activeWeek.week.menu_name || 'Sin menú asignado'}
                  </p>
                </div>
              </div>
            </div>

            {/* Family Member Selector - Only shown if customer has family members */}
            <FamilyMemberSelector
              customerId={selectedCustomer?.id || null}
              customerName={selectedCustomer?.customer_name || 'Cliente'}
              selectedFamilyMemberId={selectedFamilyMemberId}
              onFamilyMemberSelect={onFamilyMemberSelect}
              onHasFamilyMembersChange={handleHasFamilyMembersChange}
              disabled={disabled}
            />

            {/* Meal Plan Selector */}
            <div className="bg-gray-50 rounded-xl p-4">
              <MealPlanSelector
                selectedPlan={selectedPlan}
                onPlanSelect={(plan) => onPlanSelect(plan)}
                disabled={disabled}
                required={true}
              />
            </div>
          </div>

          {/* Planning Grid */}
          <MenuPlanningGrid
            activeWeek={activeWeek}
            selectedPlan={selectedPlan}
            selectedCustomer={selectedCustomer}
            selectedFamilyMemberId={selectedFamilyMemberId}
            onAddToOrder={onAddToOrder}
            onRemoveFromOrder={onRemoveFromOrder}
            orderItems={orderItems}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
};

export default MenuPlanningSection;