export interface Customer {
  id: string;
  customer_id: string;
  auth_user_id?: string;
  customer_name: string;
  customer_lastname: string;
  customer_email: string;
  customer_phone: string;
  customer_street: string;
  customer_street_number: string;
  customer_interior_number: string;
  customer_colonia: string;
  customer_delegacion: string;
  customer_postal_code: string;
  customer_delivery_instructions: string;
  customer_restrictions: string[];
  customer_notes: string;
  country_code: string;
  billing_name: string;
  rfc: string;
  billing_postal_code: string;
  billing_neighborhood: string;
  billing_street: string;
  billing_exterior_number: string;
  billing_interior_number: string;
  billing_state: string;
  billing_municipality: string;
  tax_regime: string;
  email_verified: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_id: string;
  customer_id: string;
  order_date: string;
  delivery_date: string;
  status: string;
  total_amount: number;
  created_at: string;
  updated_at: string;
}
