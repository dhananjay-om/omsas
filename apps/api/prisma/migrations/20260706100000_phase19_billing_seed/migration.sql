-- Seed subscription plans (idempotent via ON CONFLICT DO NOTHING)
INSERT INTO subscription_plans (id, name, handle, price_monthly, price_yearly, features, max_products, max_stores, trial_days, is_active, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'Starter',  'starter', 999.00,  9990.00,
   '{"unlimited_products":false,"custom_domain":false,"analytics":"basic","support":"email","api_access":false}'::jsonb,
   100, 1, 7, true, now(), now()),
  (gen_random_uuid(), 'Growth',   'growth',  2499.00, 24990.00,
   '{"unlimited_products":true,"custom_domain":true,"analytics":"advanced","support":"priority","api_access":true}'::jsonb,
   1000, 3, 7, true, now(), now()),
  (gen_random_uuid(), 'Pro',      'pro',     5999.00, 59990.00,
   '{"unlimited_products":true,"custom_domain":true,"analytics":"full","support":"dedicated","api_access":true,"white_label":true}'::jsonb,
   0, 0, 7, true, now(), now())
ON CONFLICT (handle) DO NOTHING;
