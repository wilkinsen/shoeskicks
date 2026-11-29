-- =====================================================
-- SHOESKICKS: CABANG, JAM OPERASIONAL, STORAGE BUCKET
-- Jalankan satu kali di Supabase SQL Editor.
-- =====================================================

-- Tambahkan kolom jam operasional untuk ditampilkan pada website.
ALTER TABLE public.branches
ADD COLUMN IF NOT EXISTS operating_hours text;

-- Perbarui alamat dan jam operasional cabang sesuai data ShoesKicks.
UPDATE public.branches
SET address = 'Jl. Sisingamangaraja No. 24, Teladan Barat, Medan Kota, Kota Medan, Sumatera Utara',
    operating_hours = 'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB',
    is_active = true
WHERE LOWER(name) = LOWER('ShoesKicks Medan Kota');

UPDATE public.branches
SET address = 'Jl. Gatot Subroto No. 218, Sei Sikambing B, Medan Sunggal, Kota Medan, Sumatera Utara',
    operating_hours = 'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB',
    is_active = true
WHERE LOWER(name) = LOWER('ShoesKicks Medan Sunggal');

UPDATE public.branches
SET address = 'Jl. Prof. H.M. Yamin No. 86, Perintis, Medan Timur, Kota Medan, Sumatera Utara',
    operating_hours = 'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB',
    is_active = true
WHERE LOWER(name) = LOWER('ShoesKicks Medan Timur');

-- Tambahkan cabang jika belum ada (tidak memerlukan UNIQUE constraint pada name).
INSERT INTO public.branches (name, address, operating_hours, is_active)
SELECT v.name, v.address, v.hours, true
FROM (VALUES
  ('ShoesKicks Medan Kota',
   'Jl. Sisingamangaraja No. 24, Teladan Barat, Medan Kota, Kota Medan, Sumatera Utara',
   'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB'),
  ('ShoesKicks Medan Sunggal',
   'Jl. Gatot Subroto No. 218, Sei Sikambing B, Medan Sunggal, Kota Medan, Sumatera Utara',
   'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB'),
  ('ShoesKicks Medan Timur',
   'Jl. Prof. H.M. Yamin No. 86, Perintis, Medan Timur, Kota Medan, Sumatera Utara',
   'Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB')
) AS v(name, address, hours)
WHERE NOT EXISTS (
  SELECT 1 FROM public.branches b
  WHERE LOWER(b.name) = LOWER(v.name)
);

-- Pastikan katalog services aktif dan dapat dibaca customer.
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "active branches readable" ON public.branches;
CREATE POLICY "active branches readable"
ON public.branches FOR SELECT TO anon, authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "active services readable" ON public.services;
CREATE POLICY "active services readable"
ON public.services FOR SELECT TO anon, authenticated
USING (is_active = true);

GRANT SELECT ON public.branches TO anon, authenticated;
GRANT SELECT ON public.services TO anon, authenticated;

-- Buat bucket foto privat. Ini memperbaiki error "Bucket not found".
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'shoe-photos',
  'shoe-photos',
  false,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS "customer uploads own shoe photos" ON storage.objects;
CREATE POLICY "customer uploads own shoe photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'shoe-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "customer reads own shoe photos" ON storage.objects;
CREATE POLICY "customer reads own shoe photos"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'shoe-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Verifikasi data cabang dan layanan.
SELECT name, address, operating_hours, is_active
FROM public.branches
ORDER BY name;

SELECT name, price, estimated_days_min, estimated_days_max, is_active
FROM public.services
ORDER BY sort_order;
