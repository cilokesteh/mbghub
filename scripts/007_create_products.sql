-- Global products catalog
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  perishability_score INT CHECK (perishability_score BETWEEN 1 AND 10), -- 10 = most perishable
  unit TEXT NOT NULL DEFAULT 'kg', -- kg, piece, bunch, liter, etc.
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category);
CREATE INDEX IF NOT EXISTS products_name_idx ON public.products USING gin (name gin_trgm_ops);

-- Supplier products (what each supplier offers)
CREATE TABLE IF NOT EXISTS public.supplier_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  price NUMERIC(12,2) NOT NULL,
  min_order_qty NUMERIC DEFAULT 0,
  max_daily_capacity NUMERIC, -- Maximum units supplier can provide per day
  lead_time_hours INT DEFAULT 24, -- How long to prepare/deliver
  available BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(supplier_id, product_id)
);

-- Branch products (what each branch had in stock)
CREATE TABLE IF NOT EXISTS public.branch_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  stock NUMERIC(12,2) NOT NULL,
  stock NUMERIC DEFAULT 0,
  max_daily_capacity NUMERIC, -- Maximum units supplier can provide per day
  lead_time_hours INT DEFAULT 24, -- How long to prepare/deliver
  available BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(supplier_id, product_id)
);

CREATE INDEX IF NOT EXISTS supplier_products_supplier_idx ON public.supplier_products (supplier_id);
CREATE INDEX IF NOT EXISTS supplier_products_product_idx ON public.supplier_products (product_id);
CREATE INDEX IF NOT EXISTS supplier_products_available_idx ON public.supplier_products (available);

-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;

-- Products policies
CREATE POLICY "Admins, organizations and head branches can view products" ON public.products
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'head_branch')
    )
  );

CREATE POLICY "Admins can manage products" ON public.products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Supplier products policies
CREATE POLICY "Anyone can view supplier products" ON public.supplier_products
  FOR SELECT USING (true);

CREATE POLICY "Admins and suppliers can manage supplier products" ON public.supplier_products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.supplier_users 
      WHERE user_id = auth.uid() 
      AND supplier_id = supplier_products.supplier_id
    )
  );
