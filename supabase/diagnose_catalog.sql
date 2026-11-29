-- DIAGNOSTIK KATALOG SHOESKICKS
-- Jalankan dan periksa hasil ketiga SELECT di bawah.

SELECT 'branches' AS table_name, COUNT(*) AS total_rows,
       COUNT(*) FILTER (WHERE is_active = true) AS active_rows
FROM public.branches;

SELECT id, name, address, is_active
FROM public.branches
ORDER BY name;

SELECT id, name, price, estimated_days_min, estimated_days_max, sort_order, is_active
FROM public.services
ORDER BY sort_order, name;

SELECT schemaname, tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('branches', 'services')
ORDER BY tablename, policyname;
