-- Inventory table
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  qty NUMERIC NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(branch_id, product_id)
);

CREATE INDEX IF NOT EXISTS inventory_branch_idx ON public.inventory (branch_id);
CREATE INDEX IF NOT EXISTS inventory_product_idx ON public.inventory (product_id);

-- Stock Opname table
CREATE TABLE IF NOT EXISTS public.stock_opname (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('draft', 'completed', 'cancelled')) DEFAULT 'draft',
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS stock_opname_branch_idx ON public.stock_opname (branch_id);
CREATE INDEX IF NOT EXISTS stock_opname_status_idx ON public.stock_opname (status);

-- Stock Opname Items table
CREATE TABLE IF NOT EXISTS public.stock_opname_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_opname_id UUID REFERENCES public.stock_opname(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  system_qty NUMERIC NOT NULL,
  physical_qty NUMERIC NOT NULL,
  variance_qty NUMERIC NOT NULL,
  reason TEXT, -- e.g., 'busuk', 'tumpah', 'penyusutan', 'salah_input', 'lainnya'
  unit_price NUMERIC(12,2) DEFAULT 0,
  variance_value NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS stock_opname_items_opname_idx ON public.stock_opname_items (stock_opname_id);
CREATE INDEX IF NOT EXISTS stock_opname_items_product_idx ON public.stock_opname_items (product_id);

-- Enable RLS
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_opname ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_opname_items ENABLE ROW LEVEL SECURITY;

-- Inventory policies
CREATE POLICY "Admins, organizations, and branches can view inventory" ON public.inventory
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins and branches can manage inventory" ON public.inventory
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

-- Stock Opname policies
CREATE POLICY "Admins, organizations, and branches can view stock opname" ON public.stock_opname
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins and branches can manage stock opname" ON public.stock_opname
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

-- Stock Opname Items policies
CREATE POLICY "Admins, organizations, and branches can view stock opname items" ON public.stock_opname_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stock_opname so
      WHERE so.id = stock_opname_items.stock_opname_id
      AND (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid()
          AND p.role IN ('admin', 'organization', 'branch')
        )
      )
    )
  );

CREATE POLICY "Admins and branches can manage stock opname items" ON public.stock_opname_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.stock_opname so
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE so.id = stock_opname_items.stock_opname_id
      AND p.role IN ('admin', 'branch')
    )
  );
