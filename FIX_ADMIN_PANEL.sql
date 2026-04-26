-- ========================================
-- RUN THIS ENTIRE SCRIPT IN SUPABASE SQL EDITOR
-- This fixes the admin panel subscription granting
-- ========================================

-- Step 1: Add missing columns to subscriptions table
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS product_plan TEXT;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Step 2: Update plan constraint to include all plans
ALTER TABLE public.subscriptions
  DROP CONSTRAINT IF EXISTS subscriptions_plan_check;

ALTER TABLE public.subscriptions
  ADD CONSTRAINT subscriptions_plan_check
  CHECK (plan IN ('free', 'starter', 'pro', 'elite'));

-- Step 3: Create the grant function that bypasses schema cache
CREATE OR REPLACE FUNCTION grant_user_subscription(
  p_user_id UUID,
  p_plan TEXT,
  p_expires_at TIMESTAMPTZ
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  INSERT INTO subscriptions (user_id, plan, expires_at, updated_at, created_at)
  VALUES (p_user_id, p_plan, p_expires_at, NOW(), NOW())
  ON CONFLICT (user_id)
  DO UPDATE SET 
    plan = p_plan,
    expires_at = p_expires_at,
    updated_at = NOW();
  
  SELECT json_build_object('success', true, 'plan', p_plan, 'expires_at', p_expires_at)
  INTO result;
  
  RETURN result;
END;
$$;

-- Step 4: Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 5: Add index for faster queries
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS notifications_created_at_idx ON public.notifications(created_at);

-- Done!
SELECT 'Admin panel setup complete! ✅' as status;
