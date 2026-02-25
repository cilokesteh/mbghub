-- 1. Create vehicles table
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

-- 2. Create recipes table
CREATE TABLE IF NOT EXISTS public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS recipes_branch_idx ON public.recipes (branch_id);

-- 3. Create recipe_items table
CREATE TABLE IF NOT EXISTS public.recipe_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  gross_qty NUMERIC NOT NULL,
  net_qty NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS recipe_items_recipe_idx ON public.recipe_items (recipe_id);
CREATE INDEX IF NOT EXISTS recipe_items_product_idx ON public.recipe_items (product_id);

-- 4. Create menus table
CREATE TABLE IF NOT EXISTS public.menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  menu_date DATE NOT NULL,
  total_pax INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'preparing', 'cooking', 'packing', 'delivering', 'received', 'completed')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS menus_branch_idx ON public.menus (branch_id);
CREATE INDEX IF NOT EXISTS menus_date_idx ON public.menus (menu_date);

-- 5. Create menu_items table
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  planned_quantity NUMERIC NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT menu_items_item_check CHECK (
    (recipe_id IS NOT NULL AND product_id IS NULL) OR
    (recipe_id IS NULL AND product_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS menu_items_menu_idx ON public.menu_items (menu_id);

-- 6. Create branch_deliveries table
CREATE TABLE IF NOT EXISTS public.branch_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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

-- 7. Create delivery_location_logs table
CREATE TABLE IF NOT EXISTS public.delivery_location_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_delivery_id UUID NOT NULL REFERENCES public.branch_deliveries(id) ON DELETE CASCADE,
  coords geography(Point, 4326) NOT NULL,
  covered_km NUMERIC DEFAULT 0,
  recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS delivery_loc_logs_delivery_idx ON public.delivery_location_logs (branch_delivery_id);

-- 8. Create delivery_confirmations table
CREATE TABLE IF NOT EXISTS public.delivery_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_delivery_id UUID NOT NULL REFERENCES public.branch_deliveries(id) ON DELETE CASCADE,
  received_pax INTEGER NOT NULL,
  food_condition_rating INTEGER CHECK (food_condition_rating BETWEEN 1 AND 5),
  food_variety_rating INTEGER CHECK (food_variety_rating BETWEEN 1 AND 5),
  taste_rating INTEGER CHECK (taste_rating BETWEEN 1 AND 5),
  notes TEXT,
  confirmed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS delivery_conf_delivery_idx ON public.delivery_confirmations (branch_delivery_id);

-- 9. Create spoiled_menu_items table
CREATE TABLE IF NOT EXISTS public.spoiled_menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  confirmation_id UUID NOT NULL REFERENCES public.delivery_confirmations(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  note TEXT
);
CREATE INDEX IF NOT EXISTS spoiled_menu_items_conf_idx ON public.spoiled_menu_items (confirmation_id);

-- Enable RLS
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_location_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spoiled_menu_items ENABLE ROW LEVEL SECURITY;

-- Vehicles policies
CREATE POLICY "Admins, orgs, branches view vehicles" ON public.vehicles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage vehicles" ON public.vehicles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

-- Recipes and Recipe Items policies
CREATE POLICY "Admins, orgs, branches view recipes" ON public.recipes
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage recipes" ON public.recipes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

CREATE POLICY "Admins, orgs, branches view recipe items" ON public.recipe_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage recipe items" ON public.recipe_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

-- Menus and Menu Items policies
CREATE POLICY "All authenticated can view menus" ON public.menus
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins and branches manage menus" ON public.menus
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

CREATE POLICY "All authenticated can view menu items" ON public.menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins and branches manage menu items" ON public.menu_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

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

-- Spoiled Menu Items policies
CREATE POLICY "All authenticated view spoiled menu items" ON public.spoiled_menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins, branches and schools manage spoiled menu items" ON public.spoiled_menu_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg', 'school'))
  );
