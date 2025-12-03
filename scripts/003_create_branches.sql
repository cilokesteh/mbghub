-- Branches table with geospatial coordinates
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  province TEXT,
  country TEXT DEFAULT 'Indonesia',
  phone TEXT,
  email TEXT,
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  timezone TEXT DEFAULT 'Asia/Jakarta',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add spatial index for geospatial queries
CREATE INDEX IF NOT EXISTS branches_coords_idx ON public.branches USING GIST (coords);

-- Add FK to profiles after branches exists
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_branch_id_fkey 
  FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- Branch policies
CREATE POLICY "Anyone can view branches" ON public.branches
  FOR SELECT USING (true);

CREATE POLICY "Admins can insert branches" ON public.branches
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('super_admin', 'procurement_admin')
    )
  );

CREATE POLICY "Admins can update branches" ON public.branches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('super_admin', 'procurement_admin')
    )
  );

CREATE POLICY "Super admins can delete branches" ON public.branches
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'super_admin'
    )
  );
