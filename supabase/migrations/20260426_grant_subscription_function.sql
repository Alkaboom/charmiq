-- Create a function to grant subscriptions that bypasses client schema cache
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
