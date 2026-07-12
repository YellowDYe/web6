import React, { useState, useEffect } from 'react';
import { Users, CircleAlert as AlertCircle, Loader as Loader2 } from 'lucide-react';
import { AssociatedCustomer } from '../../types/customer';
import { customerAssociationService } from '../../services/customerAssociationService';
import { ingredientService } from '../../services/ingredientService';

interface FamilyMemberSelectorProps {
  customerId: string | null;
  customerName: string;
  selectedFamilyMemberId: string | null;
  onFamilyMemberSelect: (familyMemberId: string | null) => void;
  onHasFamilyMembersChange?: (hasMembers: boolean) => void;
  disabled?: boolean;
}

const FamilyMemberSelector: React.FC<FamilyMemberSelectorProps> = ({
  customerId,
  customerName,
  selectedFamilyMemberId,
  onFamilyMemberSelect,
  onHasFamilyMembersChange,
  disabled = false
}) => {
  const [associations, setAssociations] = useState<AssociatedCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restrictionNames, setRestrictionNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (customerId) {
      loadAssociations();
    } else {
      setAssociations([]);
      setRestrictionNames({});
      onHasFamilyMembersChange?.(false);
    }
  }, [customerId]);

  const loadAssociations = async () => {
    if (!customerId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await customerAssociationService.getAssociatedCustomers(customerId);
      setAssociations(data);
      onHasFamilyMembersChange?.(data.length > 0);

      const allRestrictionIds = new Set<string>();
      data.forEach(assoc => {
        if (Array.isArray(assoc.customer.customer_restrictions)) {
          assoc.customer.customer_restrictions.forEach(id => allRestrictionIds.add(id));
        }
      });

      if (allRestrictionIds.size > 0) {
        const nameMap = await ingredientService.getIngredientNamesByIds(Array.from(allRestrictionIds));
        const names: Record<string, string> = {};
        nameMap.forEach((name, id) => { names[id] = name; });
        setRestrictionNames(names);
      }
    } catch (err: any) {
      console.error('Error loading associated customers:', err);
      setError(err.message || 'Error al cargar miembros familiares');
      onHasFamilyMembersChange?.(false);
    } finally {
      setLoading(false);
    }
  };

  const getSelectedMemberRestrictions = (): string[] => {
    if (!selectedFamilyMemberId) return [];

    const assoc = associations.find(a => a.customer.id === selectedFamilyMemberId);
    if (!assoc) return [];

    return (assoc.customer.customer_restrictions || [])
      .map(id => restrictionNames[id])
      .filter(Boolean);
  };

  const selectedAssoc = selectedFamilyMemberId
    ? associations.find(a => a.customer.id === selectedFamilyMemberId)
    : null;

  const selectedName = selectedAssoc
    ? `${selectedAssoc.customer.customer_name} ${selectedAssoc.customer.customer_lastname}`.trim()
    : customerName;

  const restrictions = getSelectedMemberRestrictions();

  if (!loading && associations.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 border-2 border-blue-500 rounded-xl p-4">
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4 text-blue-600" />
          <label className="font-semibold text-blue-900 text-sm">
            Miembro familiar
          </label>
        </div>

        {loading ? (
          <div className="flex items-center space-x-2 text-blue-600">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Cargando...</span>
          </div>
        ) : error ? (
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">{error}</span>
          </div>
        ) : (
          <>
            <select
              value={selectedFamilyMemberId || ''}
              onChange={(e) => onFamilyMemberSelect(e.target.value || null)}
              disabled={disabled || !customerId}
              className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed text-sm"
            >
              <option value="">
                {customerName} (Cliente Principal)
              </option>
              {associations.map(assoc => {
                const memberRestrictions = (assoc.customer.customer_restrictions || [])
                  .map(id => restrictionNames[id])
                  .filter(Boolean);

                const fullName = `${assoc.customer.customer_name} ${assoc.customer.customer_lastname}`.trim();

                return (
                  <option key={assoc.customer.id} value={assoc.customer.id}>
                    {fullName}
                    {memberRestrictions.length > 0 && ` (${memberRestrictions.join(', ')})`}
                  </option>
                );
              })}
            </select>

            <div className="bg-white rounded-lg p-3 border border-blue-200">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <span className="text-blue-900 font-medium">Restricciones para:</span>
                  <span className="text-blue-700 ml-1">{selectedName}</span>
                  {restrictions.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {restrictions.map((restriction, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium"
                        >
                          {restriction}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-blue-600 ml-1 text-xs">(Sin restricciones)</span>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FamilyMemberSelector;
