-- Organizations table with geospatial coordinates
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subdistrict_id UUID REFERENCES public.subdistricts(id),
  district_id UUID REFERENCES public.districts(id),
  city_id UUID REFERENCES public.cities(id),
  province_id UUID REFERENCES public.provinces(id),
  name TEXT NOT NULL,
  contact_name TEXT,
  contact_phone TEXT,
  email TEXT,
  address TEXT,
  subdistrict TEXT,
  district TEXT,
  city TEXT,
  province TEXT,
  country TEXT DEFAULT 'Indonesia',
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  rating NUMERIC(3,2) DEFAULT 0,
  reliability_score NUMERIC(5,3) DEFAULT 0,
  total_orders INT DEFAULT 0,
  on_time_rate NUMERIC(5,2) DEFAULT 0,
  spoilage_rate NUMERIC(5,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add spatial index
CREATE INDEX IF NOT EXISTS organizations_coords_idx ON public.organizations USING GIST (coords);
CREATE INDEX IF NOT EXISTS organizations_city_idx ON public.organizations (city);
CREATE INDEX IF NOT EXISTS organizations_active_idx ON public.organizations (is_active);

-- Organization users junction table (link organizations to user accounts)
CREATE TABLE IF NOT EXISTS public.organization_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'manager' CHECK (role IN ('owner', 'manager', 'staff')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- View for organizations with latitude and longitude
CREATE view v_organizations with (security_invoker = on) AS
SELECT
  *,
  ST_Y(coords::geometry) AS latitude,
  ST_X(coords::geometry) AS longitude
FROM organizations;

-- Enable RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_users ENABLE ROW LEVEL SECURITY;

-- Organization policies
CREATE POLICY "Admins, central supervisors, and regional supervisors can view active organizations" ON public.organizations
  FOR SELECT USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() 
      AND (
        p.role IN ('admin', 'central_supervisor', 'regional_supervisor')
        OR (p.role = 'organization' AND p.id = organizations.id)
      )
    )
  );

CREATE POLICY "Admins and organizations can insert organizations" ON public.organizations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization')
    )
  );

CREATE POLICY "Admins and organizations owners can update organizations" ON public.organizations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR (id = auth.uid())
  );

CREATE POLICY "Admins can delete organizations" ON public.organizations
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Organization users policies
CREATE POLICY "Admins and organizations can insert organizations users" ON public.organizations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization')
    )
  );

CREATE POLICY "Admins and organizations owners can manage organizations users" ON public.organization_users
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization')
    )
  );
