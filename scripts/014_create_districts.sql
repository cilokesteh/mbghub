-- Global districts catalog
CREATE TABLE IF NOT EXISTS public.districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  province_id UUID REFERENCES public.provinces(id),
  code BIGINT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS districts_province_idx ON public.districts (province_id);
CREATE INDEX IF NOT EXISTS districts_name_idx ON public.districts USING gin (name gin_trgm_ops);

-- Enable RLS
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;

-- Districts policies
CREATE POLICY "Anyone can view districts" ON public.districts
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage districts" ON public.districts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );
