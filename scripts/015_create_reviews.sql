-- Reviews from branches for suppliers
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id),
  branch_id UUID REFERENCES public.branches(id),
  reviewer_id UUID REFERENCES public.profiles(id),
  rating INT CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  spoilage_report BOOLEAN DEFAULT FALSE,
  on_time BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Supplier performance tracking (aggregated metrics)
CREATE TABLE IF NOT EXISTS public.supplier_performances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  on_time_deliveries INT DEFAULT 0,
  late_deliveries INT DEFAULT 0,
  spoilage_incidents INT DEFAULT 0,
  total_orders INT DEFAULT 0,
  total_revenue NUMERIC(12,2) DEFAULT 0,
  avg_lead_time_hours NUMERIC DEFAULT 0,
  avg_rating NUMERIC(3,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(supplier_id, date)
);

CREATE INDEX IF NOT EXISTS reviews_supplier_idx ON public.reviews (supplier_id);
CREATE INDEX IF NOT EXISTS reviews_order_idx ON public.reviews (order_id);
CREATE INDEX IF NOT EXISTS performance_supplier_date_idx ON public.supplier_performances (supplier_id, date DESC);

-- Enable RLS
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_performances ENABLE ROW LEVEL SECURITY;

-- Reviews policies
CREATE POLICY "Anyone can view reviews" ON public.reviews
  FOR SELECT USING (true);

CREATE POLICY "Admins and branches can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'branch')
    )
  );

-- Performance policies
CREATE POLICY "Anyone can view performance" ON public.supplier_performances
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage performance" ON public.supplier_performances
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Function to update supplier metrics after review
CREATE OR REPLACE FUNCTION update_supplier_metrics()
RETURNS TRIGGER AS $$
BEGIN
  -- Update supplier rating and metrics
  UPDATE public.suppliers s
  SET 
    rating = COALESCE((
      SELECT AVG(rating)::NUMERIC(3,2) 
      FROM public.reviews 
      WHERE supplier_id = NEW.supplier_id
    ), 0),
    on_time_rate = COALESCE((
      SELECT (COUNT(*) FILTER (WHERE on_time = true)::NUMERIC / NULLIF(COUNT(*), 0) * 100)::NUMERIC(5,2)
      FROM public.reviews 
      WHERE supplier_id = NEW.supplier_id
    ), 0),
    spoilage_rate = COALESCE((
      SELECT (COUNT(*) FILTER (WHERE spoilage_report = true)::NUMERIC / NULLIF(COUNT(*), 0) * 100)::NUMERIC(5,2)
      FROM public.reviews 
      WHERE supplier_id = NEW.supplier_id
    ), 0),
    updated_at = NOW()
  WHERE s.id = NEW.supplier_id;
  
  -- Update or insert daily performance record
  INSERT INTO public.supplier_performances (supplier_id, date, on_time_deliveries, late_deliveries, spoilage_incidents, total_orders, avg_rating)
  VALUES (
    NEW.supplier_id,
    CURRENT_DATE,
    CASE WHEN NEW.on_time THEN 1 ELSE 0 END,
    CASE WHEN NOT NEW.on_time THEN 1 ELSE 0 END,
    CASE WHEN NEW.spoilage_report THEN 1 ELSE 0 END,
    1,
    NEW.rating
  )
  ON CONFLICT (supplier_id, date) DO UPDATE SET
    on_time_deliveries = supplier_performances.on_time_deliveries + CASE WHEN NEW.on_time THEN 1 ELSE 0 END,
    late_deliveries = supplier_performances.late_deliveries + CASE WHEN NOT NEW.on_time THEN 1 ELSE 0 END,
    spoilage_incidents = supplier_performances.spoilage_incidents + CASE WHEN NEW.spoilage_report THEN 1 ELSE 0 END,
    total_orders = supplier_performances.total_orders + 1,
    avg_rating = (supplier_performances.avg_rating * supplier_performances.total_orders + NEW.rating) / (supplier_performances.total_orders + 1);
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_review_created ON public.reviews;
CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_supplier_metrics();
