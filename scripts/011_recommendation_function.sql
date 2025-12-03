-- Geo-aware supplier recommendation function
CREATE OR REPLACE FUNCTION recommend_suppliers(
  p_branch_id UUID,
  p_product_ids UUID[],
  p_needed_by TIMESTAMPTZ DEFAULT NULL,
  p_limit INT DEFAULT 10
)
RETURNS TABLE (
  supplier_id UUID,
  supplier_name TEXT,
  distance_meters FLOAT,
  within_radius BOOLEAN,
  avg_price NUMERIC,
  lead_time_hours INT,
  rating NUMERIC,
  reliability_score NUMERIC,
  on_time_rate NUMERIC,
  spoilage_rate NUMERIC,
  products_available INT,
  total_products_requested INT,
  can_meet_deadline BOOLEAN,
  recommendation_score NUMERIC
) AS $$
DECLARE
  v_branch_coords GEOGRAPHY;
  v_hours_until_needed FLOAT;
BEGIN
  -- Get branch coordinates
  SELECT coords INTO v_branch_coords
  FROM public.branches
  WHERE id = p_branch_id;
  
  -- Calculate hours until needed
  IF p_needed_by IS NOT NULL THEN
    v_hours_until_needed := EXTRACT(EPOCH FROM (p_needed_by - NOW())) / 3600;
  ELSE
    v_hours_until_needed := 9999;
  END IF;
  
  RETURN QUERY
  WITH supplier_products_agg AS (
    SELECT 
      sp.supplier_id,
      COUNT(DISTINCT sp.product_id) FILTER (WHERE sp.available = true AND sp.product_id = ANY(p_product_ids)) as products_available,
      AVG(sp.price) FILTER (WHERE sp.product_id = ANY(p_product_ids)) as avg_price,
      MAX(sp.lead_time_hours) FILTER (WHERE sp.product_id = ANY(p_product_ids)) as max_lead_time
    FROM public.supplier_products sp
    WHERE sp.product_id = ANY(p_product_ids)
    GROUP BY sp.supplier_id
    HAVING COUNT(DISTINCT sp.product_id) FILTER (WHERE sp.available = true AND sp.product_id = ANY(p_product_ids)) > 0
  ),
  supplier_scores AS (
    SELECT 
      s.id as supplier_id,
      s.name as supplier_name,
      ST_Distance(s.coords::geometry, v_branch_coords::geometry) as distance_meters,
      ST_Distance(s.coords::geometry, v_branch_coords::geometry) <= s.delivery_radius_meters as within_radius,
      spa.avg_price,
      COALESCE(spa.max_lead_time, 24) as lead_time_hours,
      COALESCE(s.rating, 0) as rating,
      COALESCE(s.reliability_score, 0) as reliability_score,
      COALESCE(s.on_time_rate, 0) as on_time_rate,
      COALESCE(s.spoilage_rate, 0) as spoilage_rate,
      spa.products_available::INT,
      ARRAY_LENGTH(p_product_ids, 1) as total_products_requested,
      (COALESCE(spa.max_lead_time, 24) <= v_hours_until_needed) as can_meet_deadline,
      -- Recommendation score calculation (weighted)
      (
        -- Proximity score (25%) - closer is better, normalized 0-1
        0.25 * (1 - LEAST(ST_Distance(s.coords::geometry, v_branch_coords::geometry) / s.delivery_radius_meters, 1)) +
        -- Reliability score (20%)
        0.20 * COALESCE(s.on_time_rate / 100, 0) +
        -- Rating score (15%)
        0.15 * COALESCE(s.rating / 5, 0) +
        -- Product coverage (15%) - percentage of requested products available
        0.15 * (spa.products_available::NUMERIC / ARRAY_LENGTH(p_product_ids, 1)) +
        -- Lead time fit (20%) - can meet deadline bonus
        0.20 * CASE WHEN COALESCE(spa.max_lead_time, 24) <= v_hours_until_needed THEN 1 ELSE 0.5 END +
        -- Low spoilage bonus (5%)
        0.05 * (1 - LEAST(COALESCE(s.spoilage_rate / 100, 0), 1))
      ) * 100 as recommendation_score
    FROM public.suppliers s
    JOIN supplier_products_agg spa ON spa.supplier_id = s.id
    WHERE s.is_active = true
    AND ST_Distance(s.coords::geometry, v_branch_coords::geometry) <= s.delivery_radius_meters
  )
  SELECT 
    ss.supplier_id,
    ss.supplier_name,
    ss.distance_meters,
    ss.within_radius,
    ss.avg_price,
    ss.lead_time_hours,
    ss.rating,
    ss.reliability_score,
    ss.on_time_rate,
    ss.spoilage_rate,
    ss.products_available,
    ss.total_products_requested,
    ss.can_meet_deadline,
    ss.recommendation_score
  FROM supplier_scores ss
  ORDER BY ss.recommendation_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
