-- Branches table with geospatial coordinates
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id),
  subdistrict_id UUID REFERENCES public.subdistricts(id),
  district_id UUID REFERENCES public.districts(id),
  city_id UUID REFERENCES public.cities(id),
  province_id UUID REFERENCES public.provinces(id),
  name TEXT NOT NULL,
  address TEXT,
  subdistrict TEXT,
  district TEXT,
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

-- Branch users junction table (link branches to user accounts)
CREATE TABLE IF NOT EXISTS public.branch_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'field_assistant' CHECK (role IN ('owner', 'field_assistant', 'preparation_coordinator', 'preparation', 'processing_coordinator', 'processing', 'packing_coordinator', 'packing', 'distribution_coordinator', 'distribution', 'washing_coordinator', 'washing', 'cleaning_service', 'security')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(branch_id, user_id)
);

-- View for organizations with latitude and longitude
CREATE view v_organizations with (security_invoker = on) AS
SELECT
  *,
  ST_Y(coords::geometry) AS latitude,
  ST_X(coords::geometry) AS longitude
FROM organizations;

-- Enable RLS
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_users ENABLE ROW LEVEL SECURITY;

-- Branch policies
CREATE POLICY "Admins, organizations, and branches can view branches" ON public.branches
  FOR SELECT USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins, organizations, and branches can insert branches" ON public.branches
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins, organizations and branches owners can update branches" ON public.branches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
    OR EXISTS (
      SELECT 1 FROM public.branch_users 
      WHERE user_id = auth.uid() 
      AND branch_id = branches.id
    )
  );

CREATE POLICY "Admins and organizations can delete branches" ON public.branches
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization')
    )
  );

-- Branch users policies
CREATE POLICY "Admins and branches can insert branch users" ON public.branch_users
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

CREATE POLICY "Admins and branch owners can manage branch users" ON public.branch_users
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );
