-- Seed data for testing

-- Insert sample branches (Jakarta, Bandung, Surabaya)
INSERT INTO public.branches (name, address, city, province, coords, phone, email) VALUES
('SupplyLink Jakarta Central', 'Jl. Sudirman No. 123', 'Jakarta', 'DKI Jakarta', ST_SetSRID(ST_MakePoint(106.8456, -6.2088), 4326)::geography, '+62-21-5551234', 'jakarta@supplylink.com'),
('SupplyLink Bandung', 'Jl. Braga No. 45', 'Bandung', 'Jawa Barat', ST_SetSRID(ST_MakePoint(107.6191, -6.9175), 4326)::geography, '+62-22-5555678', 'bandung@supplylink.com'),
('SupplyLink Surabaya', 'Jl. Tunjungan No. 78', 'Surabaya', 'Jawa Timur', ST_SetSRID(ST_MakePoint(112.7521, -7.2575), 4326)::geography, '+62-31-5559012', 'surabaya@supplylink.com')
ON CONFLICT DO NOTHING;

-- Insert sample suppliers
INSERT INTO public.suppliers (name, contact_name, contact_phone, email, address, city, province, coords, delivery_radius_meters, rating, on_time_rate, spoilage_rate) VALUES
('Fresh Farms Indonesia', 'Budi Santoso', '+62-812-1234567', 'budi@freshfarms.id', 'Jl. Pasar Induk No. 10', 'Jakarta', 'DKI Jakarta', ST_SetSRID(ST_MakePoint(106.8256, -6.1988), 4326)::geography, 30000, 4.5, 92.5, 2.1),
('Sumber Protein', 'Dewi Lestari', '+62-813-2345678', 'dewi@sumberprotein.com', 'Jl. RPH No. 25', 'Tangerang', 'Banten', ST_SetSRID(ST_MakePoint(106.6297, -6.1781), 4326)::geography, 50000, 4.2, 88.0, 3.5),
('Sayur Segar Bandung', 'Asep Hidayat', '+62-822-3456789', 'asep@sayursegar.co.id', 'Jl. Lembang No. 15', 'Bandung', 'Jawa Barat', ST_SetSRID(ST_MakePoint(107.6391, -6.8875), 4326)::geography, 40000, 4.8, 95.0, 1.2),
('Lautan Ikan Surabaya', 'Agus Setiawan', '+62-831-4567890', 'agus@lautanikan.id', 'Jl. Pelabuhan No. 50', 'Surabaya', 'Jawa Timur', ST_SetSRID(ST_MakePoint(112.7321, -7.2475), 4326)::geography, 35000, 4.6, 90.0, 2.8),
('Daging Prima', 'Rini Wulandari', '+62-857-5678901', 'rini@dagingprima.com', 'Jl. Industri No. 88', 'Bekasi', 'Jawa Barat', ST_SetSRID(ST_MakePoint(107.0008, -6.2383), 4326)::geography, 60000, 4.3, 87.5, 4.0),
('Organic Valley', 'Made Wijaya', '+62-878-6789012', 'made@organicvalley.id', 'Jl. Cisarua No. 20', 'Bogor', 'Jawa Barat', ST_SetSRID(ST_MakePoint(106.7994, -6.5971), 4326)::geography, 45000, 4.9, 96.0, 0.8),
('Telur Berkah', 'Hendra Gunawan', '+62-896-7890123', 'hendra@telurberkah.co.id', 'Jl. Peternakan No. 12', 'Cirebon', 'Jawa Barat', ST_SetSRID(ST_MakePoint(108.5500, -6.7063), 4326)::geography, 80000, 4.1, 85.0, 1.5),
('Bumbu Nusantara', 'Sri Rahayu', '+62-815-8901234', 'sri@bumbunusantara.com', 'Jl. Rempah No. 33', 'Solo', 'Jawa Tengah', ST_SetSRID(ST_MakePoint(110.8167, -7.5755), 4326)::geography, 100000, 4.4, 91.0, 0.5)
ON CONFLICT DO NOTHING;

-- Insert sample products
INSERT INTO public.products (sku, name, description, category, perishability_score, unit) VALUES
('CHKN-001', 'Ayam Potong Segar', 'Ayam potong segar kualitas premium', 'Protein', 9, 'kg'),
('BEEF-001', 'Daging Sapi Has Dalam', 'Daging sapi tenderloin premium', 'Protein', 8, 'kg'),
('FISH-001', 'Ikan Kakap Merah', 'Ikan kakap merah segar', 'Seafood', 10, 'kg'),
('FISH-002', 'Udang Windu', 'Udang windu ukuran besar', 'Seafood', 10, 'kg'),
('VEG-001', 'Kangkung', 'Kangkung segar hidroponik', 'Sayuran', 9, 'ikat'),
('VEG-002', 'Bayam Hijau', 'Bayam hijau organik', 'Sayuran', 9, 'ikat'),
('VEG-003', 'Tomat Merah', 'Tomat merah segar', 'Sayuran', 7, 'kg'),
('VEG-004', 'Bawang Merah', 'Bawang merah Brebes', 'Bumbu', 3, 'kg'),
('VEG-005', 'Bawang Putih', 'Bawang putih import', 'Bumbu', 3, 'kg'),
('VEG-006', 'Cabai Merah Keriting', 'Cabai merah keriting segar', 'Bumbu', 6, 'kg'),
('RICE-001', 'Beras Pandan Wangi', 'Beras pandan wangi premium', 'Staples', 1, 'kg'),
('EGG-001', 'Telur Ayam Negeri', 'Telur ayam negeri segar', 'Protein', 5, 'butir'),
('DAIRY-001', 'Susu Segar', 'Susu segar pasteurisasi', 'Dairy', 10, 'liter'),
('OIL-001', 'Minyak Goreng', 'Minyak goreng kelapa sawit', 'Staples', 1, 'liter'),
('SPICE-001', 'Lengkuas', 'Lengkuas segar', 'Bumbu', 4, 'kg')
ON CONFLICT (sku) DO NOTHING;

-- Insert supplier products (linking suppliers to their offerings)
INSERT INTO public.supplier_products (supplier_id, product_id, price, min_order_qty, lead_time_hours, available)
SELECT s.id, p.id, 
  CASE 
    WHEN p.category = 'Protein' THEN (35000 + random() * 15000)::NUMERIC(12,2)
    WHEN p.category = 'Seafood' THEN (50000 + random() * 30000)::NUMERIC(12,2)
    WHEN p.category = 'Sayuran' THEN (5000 + random() * 10000)::NUMERIC(12,2)
    WHEN p.category = 'Bumbu' THEN (15000 + random() * 20000)::NUMERIC(12,2)
    ELSE (10000 + random() * 10000)::NUMERIC(12,2)
  END,
  CASE WHEN p.category IN ('Protein', 'Seafood') THEN 5 ELSE 2 END,
  CASE 
    WHEN s.city = 'Jakarta' THEN 6
    WHEN s.city IN ('Tangerang', 'Bekasi', 'Bogor') THEN 12
    ELSE 24
  END,
  true
FROM public.suppliers s
CROSS JOIN public.products p
WHERE 
  (s.name = 'Fresh Farms Indonesia' AND p.category IN ('Sayuran', 'Bumbu')) OR
  (s.name = 'Sumber Protein' AND p.category = 'Protein') OR
  (s.name = 'Sayur Segar Bandung' AND p.category = 'Sayuran') OR
  (s.name = 'Lautan Ikan Surabaya' AND p.category = 'Seafood') OR
  (s.name = 'Daging Prima' AND p.category = 'Protein') OR
  (s.name = 'Organic Valley' AND p.category IN ('Sayuran', 'Dairy')) OR
  (s.name = 'Telur Berkah' AND p.sku = 'EGG-001') OR
  (s.name = 'Bumbu Nusantara' AND p.category = 'Bumbu')
ON CONFLICT DO NOTHING;
