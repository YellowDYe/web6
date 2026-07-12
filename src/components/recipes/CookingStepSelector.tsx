import React, { useState } from 'react';
import { Plus, Trash2, Settings, Package } from 'lucide-react';
import { CookingStep } from '../../types/cookingStep';
import { IngredientFormData, CookingStepFormData } from '../../types/recipe';

interface CookingStepSelectorProps {
  cookingSteps: CookingStep[];
  recipeIngredients: IngredientFormData[];
  recipeCookingSteps: CookingStepFormData[];
  onAddStep: (step: CookingStepFormData) => void;
  onRemoveStep: (index: number) => void;
  onUpdateStep: (index: number, step: CookingStepFormData) => void;
  disabled?: boolean;
}

const CookingStepSelector: React.FC<CookingStepSelectorProps> = ({
  cookingSteps,
  recipeIngredients,
  recipeCookingSteps,
  onAddStep,
  onRemoveStep,
  onUpdateStep,
  disabled = false
}) => {
  const [selectedStepId, setSelectedStepId] = useState('');
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState<number>(0);

  const selectedStep = cookingSteps.find(step => step.cooking_steps_id === selectedStepId);
  const selectedIngredient = recipeIngredients.find(ing => ing.ingredient_id === selectedIngredientId);

  // Update quantity when ingredient changes
  React.useEffect(() => {
    if (selectedIngredient) {
      setIngredientQuantity(selectedIngredient.quantity);
    }
  }, [selectedIngredient]);

  const handleAddClick = () => {
    if (!selectedStep || !selectedIngredient || ingredientQuantity <= 0) return;

    const newStep: CookingStepFormData = {
      cooking_step_id: selectedStep.cooking_steps_id,
      ingredient_id: selectedIngredient.ingredient_id,
      ingredient_quantity: ingredientQuantity,
      cooking_step_name: selectedStep.cooking_steps_name,
      ingredient_name: selectedIngredient.ingredient_name
    };

    onAddStep(newStep);

    // Reset form
    setSelectedStepId('');
    setSelectedIngredientId('');
    setIngredientQuantity(0);
  };

  if (recipeIngredients.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Settings className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <p>Primero agrega ingredientes para poder definir los pasos de cocción</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add Cooking Step Form */}
      <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Agregar Paso de Cocción</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Cooking Step Selection */}
          <div>
            <label htmlFor="step_select" className="block text-sm font-medium text-gray-700 mb-2">
              Proceso de Cocción *
            </label>
            <select
              id="step_select"
              value={selectedStepId}
              onChange={(e) => setSelectedStepId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={disabled}
            >
              <option value="">Seleccionar proceso</option>
              {cookingSteps.map((step) => (
                <option key={step.id} value={step.cooking_steps_id}>
                  {step.cooking_steps_name}
                </option>
              ))}
            </select>
          </div>

          {/* Ingredient Selection */}
          <div>
            <label htmlFor="step_ingredient_select" className="block text-sm font-medium text-gray-700 mb-2">
              Ingrediente *
            </label>
            <select
              id="step_ingredient_select"
              value={selectedIngredientId}
              onChange={(e) => setSelectedIngredientId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={disabled}
            >
              <option value="">Seleccionar ingrediente</option>
              {recipeIngredients.map((ingredient, index) => (
                <option key={index} value={ingredient.ingredient_id}>
                  {ingredient.ingredient_name} ({ingredient.quantity} {ingredient.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div>
            <label htmlFor="step_quantity" className="block text-sm font-medium text-gray-700 mb-2">
              Cantidad *
            </label>
            <input
              type="number"
              id="step_quantity"
              value={ingredientQuantity}
              onChange={(e) => setIngredientQuantity(parseFloat(e.target.value) || 0)}
              min="0"
              max={selectedIngredient?.quantity || 0}
              step="0.01"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={disabled}
              placeholder={selectedIngredient ? `Máx: ${selectedIngredient.quantity}` : '0'}
            />
          </div>
        </div>

        {/* Selected Step Description */}
        {selectedStep && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <h4 className="font-medium text-blue-900 mb-2">{selectedStep.cooking_steps_name}</h4>
            <p className="text-sm text-blue-800">{selectedStep.cooking_steps_description}</p>
          </div>
        )}

        {/* Add Button */}
        <div className="mt-4">
          <button
            type="button"
            onClick={handleAddClick}
            disabled={!selectedStepId || !selectedIngredientId || ingredientQuantity <= 0 || disabled}
            className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Paso</span>
          </button>
        </div>
      </div>

      {/* Added Cooking Steps List */}
      {recipeCookingSteps.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Pasos de Cocción Agregados</h3>
          
          <div className="space-y-3">
            {recipeCookingSteps.map((step, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="bg-secondary-100 p-2 rounded-lg">
                      <Settings className="w-4 h-4 text-secondary-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">
                        Paso {index + 1}: {step.cooking_step_name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Ingrediente: {step.ingredient_name} ({step.ingredient_quantity} {
                          recipeIngredients.find(ing => ing.ingredient_id === step.ingredient_id)?.unit || 'gr'
                        })
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveStep(index)}
                    disabled={disabled}
                   type="button"
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Eliminar paso"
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

export default CookingStepSelector;