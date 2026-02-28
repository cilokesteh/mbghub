-- Create branch_deliveries table
CREATE TABLE IF NOT EXISTS public.branch_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  pax INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'departed', 'on_route', 'arrived', 'confirmed')),
  coords geography(Point, 4326),
  departure_time TIMESTAMPTZ,
  arrival_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS branch_deliveries_menu_idx ON public.branch_deliveries (menu_id);
CREATE INDEX IF NOT EXISTS branch_deliveries_school_idx ON public.branch_deliveries (school_id);

-- Create delivery_location_logs table
CREATE TABLE IF NOT EXISTS public.delivery_location_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_delivery_id UUID NOT NULL REFERENCES public.branch_deliveries(id) ON DELETE CASCADE,
  coords geography(Point, 4326) NOT NULL,
  covered_km NUMERIC DEFAULT 0,
  recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS delivery_loc_logs_delivery_idx ON public.delivery_location_logs (branch_delivery_id);

-- Create delivery_confirmations table
CREATE TABLE IF NOT EXISTS public.delivery_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_delivery_id UUID NOT NULL REFERENCES public.branch_deliveries(id) ON DELETE CASCADE,
  received_pax INTEGER NOT NULL,
  food_condition_rating INTEGER CHECK (food_condition_rating BETWEEN 1 AND 5),
  food_variety_rating INTEGER CHECK (food_variety_rating BETWEEN 1 AND 5),
  taste_rating INTEGER CHECK (taste_rating BETWEEN 1 AND 5),
  notes TEXT,
  confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS delivery_conf_delivery_idx ON public.delivery_confirmations (branch_delivery_id);

-- Enable RLS
ALTER TABLE public.branch_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_location_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_confirmations ENABLE ROW LEVEL SECURITY;

-- Branch Deliveries policies
CREATE POLICY "All authenticated view branch deliveries" ON public.branch_deliveries
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins and branches manage branch deliveries" ON public.branch_deliveries
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

-- Delivery Location Logs policies
CREATE POLICY "All authenticated view delivery location logs" ON public.delivery_location_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Any authenticated user can insert delivery location logs" ON public.delivery_location_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
  );

-- Delivery Confirmations policies
CREATE POLICY "All authenticated view delivery confirmations" ON public.delivery_confirmations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins, branches and schools manage delivery confirmations" ON public.delivery_confirmations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg', 'school'))
  );
