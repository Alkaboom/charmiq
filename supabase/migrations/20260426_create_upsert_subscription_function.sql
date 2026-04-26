-- Create a stored function to update subscriptions
-- This bypasses Supabase JS SDK schema cache issues entirely
-- Safe to re-run

CREATE OR REPLACE FUNCTION public.upsert_user_subscription(
  p_user_id uuid,
  p_plan text,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Validate plan
  IF p_plan NOT IN ('free', 'starter', 'pro', 'elite') THEN
    RETURN jsonb_build_object('error', 'Invalid plan', 'ok', false);
  END IF;

  -- If not free plan and no expiry, set to 30 days from now
  IF p_plan != 'free' AND p_expires_at IS NULL THEN
    INSERT INTO public.subscriptions (user_id, plan, expires_at, updated_at)
    VALUES (p_user_id, p_plan, NOW() + INTERVAL '30 days', NOW())
    ON CONFLICT (user_id) DO UPDATE SET
      plan = EXCLUDED.plan,
      expires_at = EXCLUDED.expires_at,
      updated_at = NOW();
  ELSE
    -- If free plan, set expires_at to NULL
    INSERT INTO public.subscriptions (user_id, plan, expires_at, updated_at)
    VALUES (p_user_id, p_plan, CASE WHEN p_plan = 'free' THEN NULL ELSE p_expires_at END, NOW())
    ON CONFLICT (user_id) DO UPDATE SET
      plan = EXCLUDED.plan,
      expires_at = EXCLUDED.expires_at,
      updated_at = NOW();
  END IF;

  SELECT jsonb_build_object(
    'ok', true,
    'plan', p_plan,
    'expires_at', CASE WHEN p_plan = 'free' THEN NULL ELSE COALESCE(p_expires_at, NOW() + INTERVAL '30 days') END
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.upsert_user_subscription TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_user_subscription TO service_role;
