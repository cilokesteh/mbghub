-- ============================================================
-- 030_indexes.sql
-- Indexes for foreign keys that had none (join/lookup performance
-- at scale). Names are derived from the constraint name, so this
-- file is reproducible. Idempotent.
-- ============================================================

DO $$
DECLARE
  r RECORD;
  idx_name TEXT;
BEGIN
  FOR r IN
    SELECT c.conrelid::regclass AS tbl, a.attname AS col, c.conname
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f'
      AND array_length(c.conkey, 1) = 1
      AND c.connamespace::regnamespace::text = 'public'
      AND NOT EXISTS (
        SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]
      )
  LOOP
    idx_name := left('idx_' || replace(r.tbl::text, 'public.', '') || '_' || r.col, 60);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %s (%I)', idx_name, r.tbl, r.col);
  END LOOP;
END $$;

-- Hot query paths
CREATE INDEX IF NOT EXISTS idx_attendances_date ON public.attendances (date);
CREATE INDEX IF NOT EXISTS idx_attendances_branch_date ON public.attendances (branch_id, date);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read);
