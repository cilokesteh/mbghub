-- Purchase requests from branches
CREATE TABLE IF NOT EXISTS public.purchase_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number TEXT UNIQUE, -- Auto-generated PR number
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id),
  status TEXT CHECK (status IN (
    'draft', 'open', 'matched', 'ordered', 'partially_ordered',
    'dispatched', 'delivered', 'received', 'rejected', 'cancelled'
  )) DEFAULT 'draft',
  priority TEXT CHECK (priority IN ('low', 'normal', 'high', 'urgent')) DEFAULT 'normal',
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  needed_by TIMESTAMPTZ,
  notes TEXT,
  total_estimated_amount NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate request number
CREATE OR REPLACE FUNCTION generate_request_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.request_number := 'PR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('purchase_request_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS purchase_request_seq START 1;

DROP TRIGGER IF EXISTS set_request_number ON public.purchase_requests;
CREATE TRIGGER set_request_number
  BEFORE INSERT ON public.purchase_requests
  FOR EACH ROW
  WHEN (NEW.request_number IS NULL)
  EXECUTE FUNCTION generate_request_number();

-- Purchase items (line items for each request)
CREATE TABLE IF NOT EXISTS public.purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_request_id UUID REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  qty NUMERIC NOT NULL,
  unit TEXT,
  preferred_supplier_id UUID REFERENCES public.suppliers(id),
  estimated_price NUMERIC(12,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS purchase_requests_branch_idx ON public.purchase_requests (branch_id);
CREATE INDEX IF NOT EXISTS purchase_requests_status_idx ON public.purchase_requests (status);
CREATE INDEX IF NOT EXISTS purchase_items_request_idx ON public.purchase_items (purchase_request_id);

-- Enable RLS
ALTER TABLE public.purchase_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;

-- Purchase request policies
CREATE POLICY "Branch staff can view own branch requests" ON public.purchase_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (
        role IN ('super_admin', 'procurement_admin', 'auditor')
        OR branch_id = purchase_requests.branch_id
      )
    )
  );

CREATE POLICY "Branch staff can create requests" ON public.purchase_requests
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (
        role IN ('super_admin', 'procurement_admin')
        OR (role IN ('branch_manager', 'branch_staff') AND branch_id = purchase_requests.branch_id)
      )
    )
  );

CREATE POLICY "Branch managers can update own branch requests" ON public.purchase_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (
        role IN ('super_admin', 'procurement_admin')
        OR (role = 'branch_manager' AND branch_id = purchase_requests.branch_id)
      )
    )
  );

-- Purchase items policies
CREATE POLICY "View purchase items" ON public.purchase_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.purchase_requests pr
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE pr.id = purchase_items.purchase_request_id
      AND (
        p.role IN ('super_admin', 'procurement_admin', 'auditor')
        OR p.branch_id = pr.branch_id
      )
    )
  );

CREATE POLICY "Manage purchase items" ON public.purchase_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.purchase_requests pr
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE pr.id = purchase_items.purchase_request_id
      AND (
        p.role IN ('super_admin', 'procurement_admin')
        OR (p.role IN ('branch_manager', 'branch_staff') AND p.branch_id = pr.branch_id)
      )
    )
  );
