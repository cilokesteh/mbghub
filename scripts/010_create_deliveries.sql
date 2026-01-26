-- Delivery tracking
CREATE TABLE IF NOT EXISTS public.deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  driver_name TEXT,
  driver_phone TEXT,
  vehicle_plate TEXT,
  eta TIMESTAMPTZ,
  actual_arrival TIMESTAMPTZ,
  temperature_at_arrival NUMERIC, -- For cold chain tracking
  condition_notes TEXT,
  quality_passed BOOLEAN,
  received_by UUID REFERENCES public.profiles(id),
  photos JSONB DEFAULT '[]', -- Array of photo URLs
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS deliveries_order_idx ON public.deliveries (order_id);

-- Enable RLS
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins, organizations and suppliers can view deliveries" ON public.deliveries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = deliveries.order_id
      AND (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid()
          AND (p.role IN ('admin', 'organization', 'supplier') OR p.branch_id = o.branch_id)
        )
        OR EXISTS (
          SELECT 1 FROM public.supplier_users su
          WHERE su.user_id = auth.uid()
          AND su.supplier_id = o.supplier_id
        )
      )
    )
  );

CREATE POLICY "Create deliveries" ON public.deliveries
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = deliveries.order_id
      AND EXISTS (
        SELECT 1 FROM public.supplier_users su
        WHERE su.user_id = auth.uid()
        AND su.supplier_id = o.supplier_id
      )
    )
  );

CREATE POLICY "Admins and suppliers can update deliveries" ON public.deliveries
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = deliveries.order_id
      AND (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid()
          AND (p.role IN ('admin', 'supplier') OR p.branch_id = o.branch_id)
        )
        OR EXISTS (
          SELECT 1 FROM public.supplier_users su
          WHERE su.user_id = auth.uid()
          AND su.supplier_id = o.supplier_id
        )
      )
    )
  );
