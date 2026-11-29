-- SHOESKICKS: perbaikan katalog publik.
-- Aman dijalankan ulang. Tidak membuat nama/alamat cabang fiktif.
-- Pastikan cabang nyata dimasukkan di Table Editor > branches.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS estimated_days_min integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS estimated_days_max integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "active services readable" ON public.services;
CREATE POLICY "active services readable"
ON public.services FOR SELECT TO anon, authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "active branches readable" ON public.branches;
CREATE POLICY "active branches readable"
ON public.branches FOR SELECT TO anon, authenticated
USING (is_active = true);

INSERT INTO public.services
  (name, price, estimated_days_min, estimated_days_max, sort_order, is_active)
VALUES
  ('Fast Cleaning', 35000, 1, 1, 1, true),
  ('Deep Cleaning', 60000, 2, 3, 2, true),
  ('Whitening Treatment', 55000, 2, 4, 3, true),
  ('Unyellowing Treatment', 75000, 3, 5, 4, true),
  ('Suede & Nubuck Care', 65000, 2, 4, 5, true),
  ('Leather Care', 70000, 2, 4, 6, true)
ON CONFLICT (name) DO UPDATE SET
  price = EXCLUDED.price,
  estimated_days_min = EXCLUDED.estimated_days_min,
  estimated_days_max = EXCLUDED.estimated_days_max,
  sort_order = EXCLUDED.sort_order,
  is_active = true;

-- Izinkan anon membaca katalog aktif melalui PostgREST.
GRANT SELECT ON public.services TO anon, authenticated;
GRANT SELECT ON public.branches TO anon, authenticated;
