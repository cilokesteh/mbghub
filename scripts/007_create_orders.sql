-- Orders (when supplier accepts a purchase request)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE,
  purchase_request_id UUID REFERENCES public.purchase_requests(id),
  supplier_id UUID REFERENCES public.suppliers(id),
  branch_id UUID REFERENCES public.branches(id),
  status TEXT CHECK (status IN (
    'pending', 'accepted', 'preparing', 'dispatched', 
    'delivered', 'received', 'completed', 'cancelled', 'rejected'
  )) DEFAULT 'pending',
  total_amount NUMERIC(12,2) DEFAULT 0,
  accepted_at TIMESTAMPTZ,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,
  expected_delivery TIMESTAMPTZ,
  tracking_info JSONB DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  supplier_product_id UUID REFERENCES public.supplier_products(id),
  qty NUMERIC NOT NULL,
  unit TEXT,
  unit_price NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.order_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('order_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS order_seq START 1;

DROP TRIGGER IF EXISTS set_order_number ON public.orders;
CREATE TRIGGER set_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  WHEN (NEW.order_number IS NULL)
  EXECUTE FUNCTION generate_order_number();

CREATE INDEX IF NOT EXISTS orders_supplier_idx ON public.orders (supplier_id);
CREATE INDEX IF NOT EXISTS orders_branch_idx ON public.orders (branch_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON public.orders (status);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items (order_id);

-- Enable RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Order policies
CREATE POLICY "View orders" ON public.orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role IN ('super_admin', 'procurement_admin', 'auditor')
        OR p.branch_id = orders.branch_id
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.supplier_users su
      WHERE su.user_id = auth.uid()
      AND su.supplier_id = orders.supplier_id
    )
  );

CREATE POLICY "Create orders" ON public.orders
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role IN ('super_admin', 'procurement_admin')
        OR (p.role IN ('branch_manager', 'branch_staff') AND p.branch_id = orders.branch_id)
      )
    )
  );

CREATE POLICY "Update orders" ON public.orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('super_admin', 'procurement_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.supplier_users su
      WHERE su.user_id = auth.uid()
      AND su.supplier_id = orders.supplier_id
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'branch_manager'
      AND p.branch_id = orders.branch_id
    )
  );

-- Order items policies
CREATE POLICY "View order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid()
          AND (p.role IN ('super_admin', 'procurement_admin', 'auditor') OR p.branch_id = o.branch_id)
        )
        OR EXISTS (
          SELECT 1 FROM public.supplier_users su
          WHERE su.user_id = auth.uid()
          AND su.supplier_id = o.supplier_id
        )
      )
    )
  );

CREATE POLICY "Manage order items" ON public.order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE o.id = order_items.order_id
      AND (
        p.role IN ('super_admin', 'procurement_admin')
        OR (p.role IN ('branch_manager', 'branch_staff') AND p.branch_id = o.branch_id)
      )
    )
  );
