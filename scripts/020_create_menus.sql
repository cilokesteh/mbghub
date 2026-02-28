-- Create menus table
CREATE TABLE IF NOT EXISTS public.menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  menu_date DATE NOT NULL,
  total_pax INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'preparing', 'cooking', 'packing', 'delivering', 'received', 'completed')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS menus_branch_idx ON public.menus (branch_id);
CREATE INDEX IF NOT EXISTS menus_date_idx ON public.menus (menu_date);

-- Create menu_items table
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  planned_quantity NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT menu_items_item_check CHECK (
    (recipe_id IS NOT NULL AND product_id IS NULL) OR
    (recipe_id IS NULL AND product_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS menu_items_menu_idx ON public.menu_items (menu_id);

-- Create spoiled_menu_items table
CREATE TABLE IF NOT EXISTS public.spoiled_menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  confirmation_id UUID NOT NULL REFERENCES public.delivery_confirmations(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  note TEXT
);
CREATE INDEX IF NOT EXISTS spoiled_menu_items_conf_idx ON public.spoiled_menu_items (confirmation_id);

-- Enable RLS
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spoiled_menu_items ENABLE ROW LEVEL SECURITY;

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

-- Spoiled Menu Items policies
CREATE POLICY "All authenticated view spoiled menu items" ON public.spoiled_menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg', 'school'))
  );
CREATE POLICY "Admins, branches and schools manage spoiled menu items" ON public.spoiled_menu_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg', 'school'))
  );
