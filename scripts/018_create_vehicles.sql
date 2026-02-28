-- Create vehicles table
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  plate_number TEXT NOT NULL,
  last_km NUMERIC DEFAULT 0,
  service_km NUMERIC DEFAULT 0,
  last_service_km NUMERIC DEFAULT 0,
  tax_price NUMERIC DEFAULT 0,
  tax_payed_at DATE,
  last_tax_payed_at DATE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS vehicles_branch_idx ON public.vehicles (branch_id);

-- Enable RLS
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

-- Vehicles policies
CREATE POLICY "Admins, orgs, branches view vehicles" ON public.vehicles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage vehicles" ON public.vehicles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );
