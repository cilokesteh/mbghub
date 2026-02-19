 -- Suppliers table with geospatial coordinates
CREATE TABLE IF NOT EXISTS public.suppliers (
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
  delivery_radius_meters INT DEFAULT 50000, -- Default 50km delivery radius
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
CREATE INDEX IF NOT EXISTS suppliers_coords_idx ON public.suppliers USING GIST (coords);
CREATE INDEX IF NOT EXISTS suppliers_city_idx ON public.suppliers (city);
CREATE INDEX IF NOT EXISTS suppliers_active_idx ON public.suppliers (is_active);

-- Supplier users junction table (link suppliers to user accounts)
CREATE TABLE IF NOT EXISTS public.supplier_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'manager' CHECK (role IN ('owner', 'manager', 'staff')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(supplier_id, user_id)
);

-- View for organizations with latitude and longitude
CREATE view v_organizations with (security_invoker = on) AS
SELECT
  *,
  ST_Y(coords::geometry) AS latitude,
  ST_X(coords::geometry) AS longitude
FROM organizations;

-- Enable RLS
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_users ENABLE ROW LEVEL SECURITY;

-- Supplier policies
CREATE POLICY "Admins, organizations and supplier can view active suppliers" ON public.suppliers
  FOR SELECT USING (is_active = true OR EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'organization', 'supplier')
  ));

CREATE POLICY "Admins and supplier can insert suppliers" ON public.suppliers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'supplier')
    )
  );

CREATE POLICY "Admins and supplier owners can update suppliers" ON public.suppliers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.supplier_users 
      WHERE user_id = auth.uid() 
      AND supplier_id = suppliers.id
    )
  );

CREATE POLICY "Admins can delete suppliers" ON public.suppliers
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Supplier users policies
CREATE POLICY "Admins and suppliers can insert supplier users" ON public.supplier_users
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'supplier')
    )
  );

CREATE POLICY "Admins and supplier owners can manage supplier users" ON public.supplier_users
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'supplier')
    )
  );
