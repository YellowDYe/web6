import React, { useState } from 'react';
import { Plus, Trash2, TriangleAlert as AlertTriangle, Package, Search, ChevronDown, X } from 'lucide-react';
import { IngredientWithDetails } from '../../types/ingredient';
import { IngredientFormData } from '../../types/recipe';

interface IngredientSelectorProps {
  ingredients: IngredientWithDetails[];
  recipeIngredients: IngredientFormData[];
  onAddIngredient: (ingredient: IngredientFormData) => void;
  onRemoveIngredient: (index: number) => void;
  onUpdateIngredient: (index: number, ingredient: IngredientFormData) => void;
  disabled?: boolean;
}

const IngredientSelector: React.FC<IngredientSelectorProps> = ({
  ingredients,
  recipeIngredients,
  onAddIngredient,
  onRemoveIngredient,
  onUpdateIngredient,
  disabled = false
}) => {
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [quantity, setQuantity] = useState<number>(100);
  const [unit, setUnit] = useState<'gr' | 'ml'>('gr');
  const [restrictionManagement, setRestrictionManagement] = useState<'Block' | 'Remove' | 'Ignore' | 'Substitute'>('Ignore');
  const [substitutionIngredientId, setSubstitutionIngredientId] = useState('');
  const [ingredientSearchTerm, setIngredientSearchTerm] = useState('');
  const [isIngredientDropdownOpen, setIsIngredientDropdownOpen] = useState(false);
  const [substitutionSearchTerm, setSubstitutionSearchTerm] = useState('');
  const [isSubstitutionDropdownOpen, setIsSubstitutionDropdownOpen] = useState(false);

  const selectedIngredient = ingredients.find(ing => ing.ingredient_id === selectedIngredientId);
  const hasRestriction = selectedIngredient?.ingredient_restriction;
  const needsSubstitution = restrictionManagement === 'Substitute';

  // Filter out already added ingredients
  const availableIngredients = ingredients.filter(
    ing => !recipeIngredients.some(recipeIng => recipeIng.ingredient_id === ing.ingredient_id)
  );

  // Filter ingredients based on search term
  const filteredIngredients = availableIngredients.filter(ingredient => {
    if (!ingredientSearchTerm.trim()) return true;
    const searchLower = ingredientSearchTerm.toLowerCase();
    return ingredient.ingredient_name.toLowerCase().includes(searchLower) ||
           (ingredient.category_name && ingredient.category_name.toLowerCase().includes(searchLower));
  });

  // Available substitution ingredients (exclude the selected ingredient and already added ones)
  const availableSubstitutions = ingredients.filter(
    ing => ing.ingredient_id !== selectedIngredientId && 
           !recipeIngredients.some(recipeIng => recipeIng.ingredient_id === ing.ingredient_id)
  );

  // Filter substitution ingredients based on search term
  const filteredSubstitutions = availableSubstitutions.filter(ingredient => {
    if (!substitutionSearchTerm.trim()) return true;
    const searchLower = substitutionSearchTerm.toLowerCase();
    return ingredient.ingredient_name.toLowerCase().includes(searchLower) ||
           (ingredient.category_name && ingredient.category_name.toLowerCase().includes(searchLower));
  });
  const handleAddClick = () => {
    if (!selectedIngredient || quantity <= 0) return;

    const newIngredient: IngredientFormData = {
      ingredient_id: selectedIngredient.ingredient_id,
      quantity,
      unit,
      ingredient_name: selectedIngredient.ingredient_name,
      ingredient_cost: selectedIngredient.ingredient_cost,
      ingredient_calories: selectedIngredient.ingredient_calories,
      ingredient_carbs: selectedIngredient.ingredient_carbs,
      ingredient_protein: selectedIngredient.ingredient_protein,
      ingredient_fats: selectedIngredient.ingredient_fats,
      ingredient_restriction: selectedIngredient.ingredient_restriction,
      restriction_management: hasRestriction ? restrictionManagement : undefined,
      substitution_ingredient_id: needsSubstitution ? substitutionIngredientId : undefined,
      substitution_ingredient_name: needsSubstitution 
        ? ingredients.find(ing => ing.ingredient_id === substitutionIngredientId)?.ingredient_name 
        : undefined
    };

    onAddIngredient(newIngredient);

    // Reset form
    setSelectedIngredientId('');
    setQuantity(100);
    setUnit('gr');
    setRestrictionManagement('Ignore');
    setSubstitutionIngredientId('');
    setIngredientSearchTerm('');
    setSubstitutionSearchTerm('');
  };

  const handleIngredientSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIngredientSearchTerm(e.target.value);
    setIsIngredientDropdownOpen(true);
  };

  const handleIngredientSelect = (ingredientId: string) => {
    setSelectedIngredientId(ingredientId);
    const ingredient = availableIngredients.find(ing => ing.ingredient_id === ingredientId);
    setIngredientSearchTerm(ingredient ? ingredient.ingredient_name : '');
    setIsIngredientDropdownOpen(false);
  };

  const handleIngredientInputFocus = () => {
    setIsIngredientDropdownOpen(true);
  };

  const handleIngredientInputBlur = () => {
    // Delay closing to allow for option selection
    setTimeout(() => {
      setIsIngredientDropdownOpen(false);
    }, 200);
  };

  const clearIngredientSearch = () => {
    setIngredientSearchTerm('');
    setSelectedIngredientId('');
    setIsIngredientDropdownOpen(false);
  };

  const handleSubstitutionSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubstitutionSearchTerm(e.target.value);
    setIsSubstitutionDropdownOpen(true);
  };

  const handleSubstitutionSelect = (ingredientId: string) => {
    setSubstitutionIngredientId(ingredientId);
    const ingredient = availableSubstitutions.find(ing => ing.ingredient_id === ingredientId);
    setSubstitutionSearchTerm(ingredient ? ingredient.ingredient_name : '');
    setIsSubstitutionDropdownOpen(false);
  };

  const handleSubstitutionInputFocus = () => {
    setIsSubstitutionDropdownOpen(true);
  };

  const handleSubstitutionInputBlur = () => {
    // Delay closing to allow for option selection
    setTimeout(() => {
      setIsSubstitutionDropdownOpen(false);
    }, 200);
  };

  const clearSubstitutionSearch = () => {
    setSubstitutionSearchTerm('');
    setSubstitutionIngredientId('');
    setIsSubstitutionDropdownOpen(false);
  };

  const getSelectedSubstitutionName = () => {
    if (!substitutionIngredientId) return '';
    const ingredient = availableSubstitutions.find(ing => ing.ingredient_id === substitutionIngredientId);
    return ingredient ? ingredient.ingredient_name : '';
  };
  const getSelectedIngredientName = () => {
    if (!selectedIngredientId) return '';
    const ingredient = availableIngredients.find(ing => ing.ingredient_id === selectedIngredientId);
    return ingredient ? ingredient.ingredient_name : '';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Add Ingredient Form */}
      <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Agregar Ingrediente</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Ingredient Selection */}
          <div className="lg:col-span-2">
            <label htmlFor="ingredient_select" className="block text-sm font-medium text-gray-700 mb-2">
              Ingrediente *
            </label>
            <div className="relative">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={isIngredientDropdownOpen ? ingredientSearchTerm : getSelectedIngredientName()}
                  onChange={handleIngredientSearch}
                  onFocus={handleIngredientInputFocus}
                  onBlur={handleIngredientInputBlur}
                  placeholder="Buscar ingrediente..."
                  className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  disabled={disabled}
                />
                {selectedIngredientId && (
                  <button
                    type="button"
                    onClick={clearIngredientSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    disabled={disabled}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <ChevronDown className="absolute right-8 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              
              {/* Dropdown */}
              {isIngredientDropdownOpen && !disabled && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {filteredIngredients.length > 0 ? (
                    <div className="py-2">
                      {filteredIngredients.map((ingredient) => (
                        <button
                          key={ingredient.ingredient_id}
                          type="button"
                          onClick={() => handleIngredientSelect(ingredient.ingredient_id)}
                          className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                            selectedIngredientId === ingredient.ingredient_id ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
                          }`}
                        >
                          <div className="font-medium">{ingredient.ingredient_name}</div>
                          <div className="text-sm text-gray-500">{ingredient.category_name}</div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 px-4 text-center text-gray-500">
                      No se encontraron ingredientes
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
              Cantidad *
            </label>
            <input
              type="number"
              id="quantity"
              value={quantity}
              onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={disabled}
            />
          </div>

          {/* Unit */}
          <div>
            <label htmlFor="unit" className="block text-sm font-medium text-gray-700 mb-2">
              Unidad *
            </label>
            <select
              id="unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'gr' | 'ml')}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={disabled}
            >
              <option value="gr">Gramos (gr)</option>
              <option value="ml">Mililitros (ml)</option>
            </select>
          </div>
        </div>

        {/* Restriction Management - Only show if ingredient has restrictions */}
        {hasRestriction && (
          <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-xl">
            <div className="flex items-center mb-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 mr-2" />
              <span className="text-sm font-medium text-orange-800">
                Este ingrediente tiene restricciones dietéticas
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="restriction_management" className="block text-sm font-medium text-gray-700 mb-2">
                  Manejo de Restricción *
                </label>
                <select
                  id="restriction_management"
                  value={restrictionManagement}
                  onChange={(e) => setRestrictionManagement(e.target.value as any)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  disabled={disabled}
                >
                  <option value="Block">Bloquear</option>
                  <option value="Remove">Remover</option>
                  <option value="Ignore">Ignorar</option>
                  <option value="Substitute">Sustituir</option>
                </select>
              </div>

              {/* Substitution Ingredient - Only show when "Substitute" is selected */}
              {needsSubstitution && (
                <div>
                  <label htmlFor="substitution_ingredient" className="block text-sm font-medium text-gray-700 mb-2">
                    Ingrediente Sustituto *
                  </label>
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        id="substitution_ingredient"
                        value={isSubstitutionDropdownOpen ? substitutionSearchTerm : getSelectedSubstitutionName()}
                        onChange={handleSubstitutionSearch}
                        onFocus={handleSubstitutionInputFocus}
                        onBlur={handleSubstitutionInputBlur}
                        placeholder="Buscar ingrediente sustituto..."
                        className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                        disabled={disabled}
                      />
                      {substitutionIngredientId && (
                        <button
                          type="button"
                          onClick={clearSubstitutionSearch}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                          disabled={disabled}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <ChevronDown className="absolute right-8 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>
                    
                    {/* Substitution Dropdown */}
                    {isSubstitutionDropdownOpen && !disabled && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                        {filteredSubstitutions.length > 0 ? (
                          <div className="py-2">
                            {filteredSubstitutions.map((ingredient) => (
                              <button
                                key={ingredient.ingredient_id}
                                type="button"
                                onClick={() => handleSubstitutionSelect(ingredient.ingredient_id)}
                                className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                                  substitutionIngredientId === ingredient.ingredient_id ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
                                }`}
                              >
                                <div className="font-medium">{ingredient.ingredient_name}</div>
                                <div className="text-sm text-gray-500">{ingredient.category_name}</div>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="py-4 px-4 text-center text-gray-500">
                            No se encontraron ingredientes sustitutos
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Add Button */}
        <div className="mt-4">
          <button
            type="button"
            onClick={handleAddClick}
            disabled={!selectedIngredientId || quantity <= 0 || (needsSubstitution && !substitutionIngredientId) || disabled}
            className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Ingrediente</span>
          </button>
        </div>
      </div>

      {/* Added Ingredients List */}
      {recipeIngredients.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Ingredientes Agregados</h3>
          
          <div className="space-y-3">
            {recipeIngredients.map((ingredient, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="bg-primary-100 p-2 rounded-lg">
                      <Package className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">
                        {ingredient.ingredient_name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {ingredient.quantity} {ingredient.unit}
                        {ingredient.restriction_management && (
                          <span className="ml-2 text-orange-600">
                            • Restricción: {ingredient.restriction_management}
                          </span>
                        )}
                        {ingredient.substitution_ingredient_name && (
                          <span className="ml-2 text-blue-600">
                            • Sustituto: {ingredient.substitution_ingredient_name}
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-500">
                        Costo: {formatCurrency((ingredient.ingredient_cost || 0) / 1000 * ingredient.quantity)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveIngredient(index)}
                    disabled={disabled}
                   type="button"
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Eliminar ingrediente"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default IngredientSelector;