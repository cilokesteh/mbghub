-- Schools table with geospatial coordinates
CREATE TABLE IF NOT EXISTS public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  subdistrict_id UUID REFERENCES public.subdistricts(id),
  district_id UUID REFERENCES public.districts(id),
  city_id UUID REFERENCES public.cities(id),
  province_id UUID REFERENCES public.provinces(id),
  code TEXT,
  name TEXT NOT NULL,
  npsn TEXT,
  accreditation TEXT DEFAULT 'Tidak Terakreditasi' CHECK (accreditation IN (
    'A', 'B', 'C', 'Tidak Terakreditasi', 'Terakreditasi'
  )),
  education_type TEXT DEFAULT 'SD' CHECK (education_type IN (
    'SD', 'SMP', 'SMA', 'SMK', 'MI', 'MTs', 'MA'
  )),
  contact_name TEXT,
  contact_phone TEXT,
  email TEXT,
  post_code TEXT,
  address TEXT,
  subdistrict TEXT,
  district TEXT,
  city TEXT,
  province TEXT,
  country TEXT DEFAULT 'Indonesia',
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  total_students INT DEFAULT 0,
  total_female_students INT DEFAULT 0,
  total_male_students INT DEFAULT 0,
  status CHAR(1) DEFAULT 'N' CHECK (status IN ('N', 'S')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add spatial index
CREATE INDEX IF NOT EXISTS schools_coords_idx ON public.schools USING GIST (coords);
CREATE INDEX IF NOT EXISTS schools_city_idx ON public.schools (city);
CREATE INDEX IF NOT EXISTS schools_active_idx ON public.schools (is_active);

-- School users junction table (link schools to user accounts)
CREATE TABLE IF NOT EXISTS public.school_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'manager' CHECK (role IN ('owner', 'manager', 'staff')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(school_id, user_id)
);

-- View for organizations with latitude and longitude
CREATE view v_organizations with (security_invoker = on) AS
SELECT
  *,
  ST_Y(coords::geometry) AS latitude,
  ST_X(coords::geometry) AS longitude
FROM organizations;

-- Enable RLS
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_users ENABLE ROW LEVEL SECURITY;

-- School policies
CREATE POLICY "Admins, branches and schools can view active schools" ON public.schools
  FOR SELECT USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch', 'school')
    )
  );

CREATE POLICY "Admins, branches and schools can insert schools" ON public.schools
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch', 'school')
    )
  );

CREATE POLICY "Admins, branches and school owners can update schools" ON public.schools
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch', 'school')
    )
    OR EXISTS (
      SELECT 1 FROM public.school_users 
      WHERE user_id = auth.uid() 
      AND school_id = schools.id
    )
  );

CREATE POLICY "Admins and branches can delete schools" ON public.schools
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

-- School users policies
CREATE POLICY "Admins and schools can insert school users" ON public.school_users
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'school')
    )
  );

CREATE POLICY "Admins and school owners can manage school users" ON public.school_users
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'school')
    )
  );
