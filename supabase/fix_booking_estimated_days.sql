-- ==========================================================
-- SHOESKICKS: FIX KOLOM ESTIMASI BOOKING
-- Error sebelumnya:
-- Could not find the 'estimated_days_max' column of 'bookings'
-- ==========================================================

BEGIN;

-- Kode js/booking.js mengirim dua kolom estimasi berikut.
-- Tambahkan keduanya agar cocok dengan payload website.
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS estimated_days_min integer,
  ADD COLUMN IF NOT EXISTS estimated_days_max integer;

-- Isi data estimasi untuk booking lama jika nilainya masih NULL.
-- Nilai diambil dari tabel services melalui service_id.
UPDATE public.bookings AS b
SET
  estimated_days_min = COALESCE(b.estimated_days_min, s.estimated_days_min),
  estimated_days_max = COALESCE(b.estimated_days_max, s.estimated_days_max)
FROM public.services AS s
WHERE b.service_id = s.id
  AND (
    b.estimated_days_min IS NULL
    OR b.estimated_days_max IS NULL
  );

COMMIT;

-- Minta PostgREST memuat ulang schema cache.
NOTIFY pgrst, 'reload schema';

-- Verifikasi kolom yang sekarang tersedia.
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'bookings'
  AND column_name IN (
    'customer_phone',
    'estimated_days_min',
    'estimated_days_max'
  )
ORDER BY column_name;
