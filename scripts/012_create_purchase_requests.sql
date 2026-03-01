  -- Purchase orders from branches
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_number TEXT UNIQUE, -- Auto-generated PR number
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id),
  status TEXT CHECK (status IN (
    'draft', 'open', 'matched', 'ordered', 'partially_ordered',
    'rejected', 'cancelled'
  )) DEFAULT 'draft',
  priority TEXT CHECK (priority IN ('low', 'normal', 'high', 'urgent')) DEFAULT 'normal',
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  needed_by TIMESTAMPTZ,
  notes TEXT,
  total_estimated_amount NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Purchase items (line items for each purchase order)
CREATE TABLE IF NOT EXISTS public.purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  qty NUMERIC NOT NULL,
  unit TEXT,
  supplier_product_id UUID REFERENCES public.suppliers(id),
  estimated_price NUMERIC(12,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS purchase_orders_branch_idx ON public.purchase_orders (branch_id);
CREATE INDEX IF NOT EXISTS purchase_orders_status_idx ON public.purchase_orders (status);
CREATE INDEX IF NOT EXISTS purchase_items_purchase_order_idx ON public.purchase_items (purchase_order_id);

-- Enable RLS
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;

-- Purchase order policies
CREATE POLICY "Admins, organizations and branches can view purchase orders" ON public.purchase_orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins and branches can create purchase orders" ON public.purchase_orders
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

CREATE POLICY "Admins, organizations and branches can update purchase orders" ON public.purchase_orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins can delete purchase orders" ON public.purchase_orders
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Purchase items policies
CREATE POLICY "Admins and branches can insert purchase items" ON public.purchase_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

CREATE POLICY "Admins, organizations and branches can manage purchase items" ON public.purchase_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

-- Auto-generate purchase order number
CREATE OR REPLACE FUNCTION generate_purchase_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.purchase_order_number := 'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('purchase_order_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS purchase_order_seq START 1;

DROP TRIGGER IF EXISTS set_purchase_order_number ON public.purchase_orders;
CREATE TRIGGER set_purchase_order_number
  BEFORE INSERT ON public.purchase_orders
  FOR EACH ROW
  WHEN (NEW.purchase_order_number IS NULL)
  EXECUTE FUNCTION generate_purchase_order_number();

-- Function to expire purchase orders
CREATE OR REPLACE FUNCTION expire_purchase_orders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE purchase_orders
  SET 
    status = 'cancelled',
    notes = COALESCE(notes, '') || E'\n[System]: Automatically cancelled due to expiration.',
    updated_at = NOW()
  WHERE 
    status = 'open' 
    AND needed_by < NOW();
END;
$$;
