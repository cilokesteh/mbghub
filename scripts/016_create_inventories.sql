-- Inventories table
CREATE TABLE IF NOT EXISTS public.inventories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  qty NUMERIC NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(branch_id, product_id)
);

CREATE INDEX IF NOT EXISTS inventories_branch_idx ON public.inventories (branch_id);
CREATE INDEX IF NOT EXISTS inventories_product_idx ON public.inventories (product_id);

-- Enable RLS
ALTER TABLE public.inventories ENABLE ROW LEVEL SECURITY;

-- Inventories policies
CREATE POLICY "Admins, organizations, and branches can view inventories" ON public.inventories
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'organization', 'branch')
    )
  );

CREATE POLICY "Admins and branches can manage inventories" ON public.inventories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );
