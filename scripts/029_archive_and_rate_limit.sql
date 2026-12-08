-- ============================================================
-- 029_archive_and_rate_limit.sql
-- Data retention for attendances + signup rate limiting.
-- Idempotent: safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- A. Attendances archive (old rows moved out of the hot table)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendances_archive (LIKE public.attendances INCLUDING ALL);

ALTER TABLE public.attendances_archive ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view archived attendances" ON public.attendances_archive;
CREATE POLICY "Admins can view archived attendances" ON public.attendances_archive
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Move rows older than p_retention_months into the archive and delete them
-- from the hot table. Returns the number of rows archived.
CREATE OR REPLACE FUNCTION public.archive_old_attendances(p_retention_months INT DEFAULT 12)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  moved INT := 0;
BEGIN
  WITH moved_rows AS (
    DELETE FROM public.attendances
    WHERE date < (CURRENT_DATE - make_interval(months => p_retention_months))
    RETURNING *
  )
  INSERT INTO public.attendances_archive
  SELECT * FROM moved_rows;
  GET DIAGNOSTICS moved = ROW_COUNT;
  RETURN moved;
END;
$$;

-- Cron route runs as service_role; nobody else should call it.
REVOKE EXECUTE ON FUNCTION public.archive_old_attendances(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.archive_old_attendances(INT) TO service_role;

-- ------------------------------------------------------------
-- B. Signup rate limiting (fixed window, per identifier)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.signup_rate_limits (
  identifier TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attempts INT NOT NULL DEFAULT 0
);

ALTER TABLE public.signup_rate_limits ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only the SECURITY DEFINER function touches it.
REVOKE ALL ON public.signup_rate_limits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_signup_rate_limit(
  p_identifier TEXT,
  p_max INT DEFAULT 5,
  p_window_seconds INT DEFAULT 3600
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempts INT;
BEGIN
  IF p_identifier IS NULL OR length(p_identifier) = 0 THEN
    p_identifier := 'unknown';
  END IF;

  INSERT INTO public.signup_rate_limits (identifier, window_start, attempts)
  VALUES (p_identifier, NOW(), 1)
  ON CONFLICT (identifier) DO UPDATE SET
    attempts = CASE
      WHEN signup_rate_limits.window_start < NOW() - make_interval(secs => p_window_seconds) THEN 1
      ELSE signup_rate_limits.attempts + 1
    END,
    window_start = CASE
      WHEN signup_rate_limits.window_start < NOW() - make_interval(secs => p_window_seconds) THEN NOW()
      ELSE signup_rate_limits.window_start
    END
  RETURNING attempts INTO v_attempts;

  RETURN v_attempts <= p_max;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_signup_rate_limit(TEXT, INT, INT) TO anon, authenticated;
