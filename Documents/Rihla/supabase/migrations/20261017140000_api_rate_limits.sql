/*
# Rihla — API Rate Limiting Schema
# Protects Edge Functions (OpenAI & Google Search) against abuse.
*/

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  request_count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_endpoint UNIQUE (user_id, endpoint)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_user_endpoint ON public.api_rate_limits (user_id, endpoint);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view their own rate limits
CREATE POLICY "select_own_rate_limits" ON public.api_rate_limits
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Atomic rate check and increment function (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_user_id uuid,
  p_endpoint text,
  p_max_requests int,
  p_window_seconds int
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rec record;
  v_now timestamptz := now();
BEGIN
  -- Lock row for atomic update
  SELECT * INTO v_rec
  FROM public.api_rate_limits
  WHERE user_id = p_user_id AND endpoint = p_endpoint
  FOR UPDATE;

  -- First request for this user & endpoint
  IF NOT FOUND THEN
    INSERT INTO public.api_rate_limits (user_id, endpoint, request_count, window_start, updated_at)
    VALUES (p_user_id, p_endpoint, 1, v_now, v_now);
    RETURN true;
  END IF;

  -- Window expired: reset window
  IF v_now > v_rec.window_start + (p_window_seconds || ' seconds')::interval THEN
    UPDATE public.api_rate_limits
    SET request_count = 1,
        window_start = v_now,
        updated_at = v_now
    WHERE user_id = p_user_id AND endpoint = p_endpoint;
    RETURN true;
  END IF;

  -- Within window, check quota
  IF v_rec.request_count >= p_max_requests THEN
    RETURN false; -- Exceeded limit
  END IF;

  -- Under quota: increment count
  UPDATE public.api_rate_limits
  SET request_count = v_rec.request_count + 1,
      updated_at = v_now
  WHERE user_id = p_user_id AND endpoint = p_endpoint;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_rate_limit(uuid, text, int, int) TO authenticated;
