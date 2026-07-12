/*
  # Fix Unindexed Foreign Keys

  Adds covering indexes for all foreign key columns that lack them.
  This prevents sequential scans when performing JOINs or cascading operations.

  Tables affected:
  - public.ingredients (ingredient_category_id, supplier_id)
  - public.loyalty_point_transactions (order_id)
  - public.loyalty_reward_redemptions (reward_id)
  - public.paypal_config (created_by, updated_by)
  - public.recipe_ingredients (recipe_substitute_ingredient_id)
  - public.subscription_orders (order_id)
  - public.subscriptions (delivery_option_id, meal_plan_id)
  - public.user_invitations (role_id)
*/

CREATE INDEX IF NOT EXISTS idx_ingredients_ingredient_category_id
  ON public.ingredients (ingredient_category_id);

CREATE INDEX IF NOT EXISTS idx_ingredients_supplier_id
  ON public.ingredients (supplier_id);

CREATE INDEX IF NOT EXISTS idx_loyalty_point_transactions_order_id
  ON public.loyalty_point_transactions (order_id);

CREATE INDEX IF NOT EXISTS idx_loyalty_reward_redemptions_reward_id
  ON public.loyalty_reward_redemptions (reward_id);

CREATE INDEX IF NOT EXISTS idx_paypal_config_created_by
  ON public.paypal_config (created_by);

CREATE INDEX IF NOT EXISTS idx_paypal_config_updated_by
  ON public.paypal_config (updated_by);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_substitute_ingredient_id
  ON public.recipe_ingredients (recipe_substitute_ingredient_id);

CREATE INDEX IF NOT EXISTS idx_subscription_orders_order_id
  ON public.subscription_orders (order_id);

CREATE INDEX IF NOT EXISTS idx_subscriptions_delivery_option_id
  ON public.subscriptions (delivery_option_id);

CREATE INDEX IF NOT EXISTS idx_subscriptions_meal_plan_id
  ON public.subscriptions (meal_plan_id);

CREATE INDEX IF NOT EXISTS idx_user_invitations_role_id
  ON public.user_invitations (role_id);
