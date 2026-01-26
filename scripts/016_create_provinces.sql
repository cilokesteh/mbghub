-- Global provinces catalog
CREATE TABLE IF NOT EXISTS public.provinces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code BIGINT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS provinces_name_idx ON public.provinces USING gin (name gin_trgm_ops);

-- Enable RLS
ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;

-- Provinces policies
CREATE POLICY "Anyone can view provinces" ON public.provinces
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage provinces" ON public.provinces
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );
