export interface ExpenseConcept {
  id: string;
  expense_concept_id: string;
  expense_concept_name: string;
  expense_concept_description: string;
  created_at: string;
  updated_at: string;
}

export interface CreateExpenseConceptData {
  expense_concept_name: string;
  expense_concept_description: string;
}

export interface UpdateExpenseConceptData {
  expense_concept_name?: string;
  expense_concept_description?: string;
}