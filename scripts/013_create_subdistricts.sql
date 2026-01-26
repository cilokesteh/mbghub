-- Global subdistricts catalog
CREATE TABLE IF NOT EXISTS public.subdistricts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID REFERENCES public.districts(id),
  code BIGINT,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subdistricts_district_idx ON public.subdistricts (district_id);
CREATE INDEX IF NOT EXISTS subdistricts_name_idx ON public.subdistricts USING gin (name gin_trgm_ops);

-- Enable RLS
ALTER TABLE public.subdistricts ENABLE ROW LEVEL SECURITY;

-- Subdistricts policies
CREATE POLICY "Anyone can view subdistricts" ON public.subdistricts
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage subdistricts" ON public.subdistricts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );
