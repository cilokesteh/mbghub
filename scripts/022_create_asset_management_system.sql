-- 1. Create assets table
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  asset_number TEXT UNIQUE NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  location TEXT,
  purchase_date DATE NOT NULL,
  purchase_price NUMERIC NOT NULL DEFAULT 0,
  useful_life_years NUMERIC NOT NULL DEFAULT 1,
  salvage_value NUMERIC NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  quantity_maintenance INTEGER NOT NULL DEFAULT 0,
  quantity_lost INTEGER NOT NULL DEFAULT 0,
  quantity_disposed INTEGER NOT NULL DEFAULT 0,
  quantity_retired INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS assets_branch_idx ON public.assets (branch_id);
CREATE INDEX IF NOT EXISTS assets_asset_number_idx ON public.assets (asset_number);

-- 2. Create asset_transactions table
CREATE TABLE IF NOT EXISTS public.asset_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('lost', 'disposed', 'maintenance', 'retired', 'returned_to_active')),
  quantity INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  reported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS asset_transactions_asset_idx ON public.asset_transactions (asset_id);

-- Enable RLS
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_transactions ENABLE ROW LEVEL SECURITY;

-- Assets policies
CREATE POLICY "Admins, orgs, branches view assets" ON public.assets
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage assets" ON public.assets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );

-- Asset Transactions policies
CREATE POLICY "Admins, orgs, branches view asset transactions" ON public.asset_transactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'organization', 'branch', 'sppg'))
  );
CREATE POLICY "Admins and branches manage asset transactions" ON public.asset_transactions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'branch', 'sppg'))
  );
