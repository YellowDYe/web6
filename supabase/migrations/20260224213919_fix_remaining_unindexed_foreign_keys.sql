/*
  # Fix Remaining Unindexed Foreign Keys

  Adds covering indexes for the 12 foreign key columns still missing them.

  Tables:
  - public.app_users (role_id)
  - public.cms_media (uploaded_by)
  - public.expenses (supplier_id)
  - public.recipe_steps (cooking_step_id, ingredient_id)
  - public.recipes (recipe_container)
  - public.role_permissions (permission_id)
  - public.subscription_history (subscription_id)
  - public.subscription_orders (subscription_id)
  - public.user_invitations (accepted_by_auth_id, created_user_id, invited_by)
*/

CREATE INDEX IF NOT EXISTS idx_app_users_role_id ON public.app_users (role_id);
CREATE INDEX IF NOT EXISTS idx_cms_media_uploaded_by ON public.cms_media (uploaded_by);
CREATE INDEX IF NOT EXISTS idx_expenses_supplier_id ON public.expenses (supplier_id);
CREATE INDEX IF NOT EXISTS idx_recipe_steps_cooking_step_id ON public.recipe_steps (cooking_step_id);
CREATE INDEX IF NOT EXISTS idx_recipe_steps_ingredient_id ON public.recipe_steps (ingredient_id);
CREATE INDEX IF NOT EXISTS idx_recipes_recipe_container ON public.recipes (recipe_container);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON public.role_permissions (permission_id);
CREATE INDEX IF NOT EXISTS idx_subscription_history_subscription_id ON public.subscription_history (subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_orders_subscription_id ON public.subscription_orders (subscription_id);
CREATE INDEX IF NOT EXISTS idx_user_invitations_accepted_by_auth_id ON public.user_invitations (accepted_by_auth_id);
CREATE INDEX IF NOT EXISTS idx_user_invitations_created_user_id ON public.user_invitations (created_user_id);
CREATE INDEX IF NOT EXISTS idx_user_invitations_invited_by ON public.user_invitations (invited_by);
