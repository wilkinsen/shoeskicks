-- Jalankan SEKALI di Supabase SQL Editor setelah schema.sql.
-- Data cabang disalin dari dokumen Knowledge Base ShoesKicks yang disertakan project.
-- Tidak membuat duplikat jika nama cabang sudah ada.

insert into public.branches (name, address, is_active)
select v.name, v.address, true
from (values
  ('ShoesKicks Medan Kota', 'Jl. Sisingamangaraja No. 24, Teladan Barat, Medan Kota, Kota Medan, Sumatera Utara'),
  ('ShoesKicks Medan Sunggal', 'Jl. Gatot Subroto No. 218, Sei Sikambing B, Medan Sunggal, Kota Medan, Sumatera Utara'),
  ('ShoesKicks Medan Timur', 'Jl. Prof. H.M. Yamin No. 86, Perintis, Medan Timur, Kota Medan, Sumatera Utara')
) as v(name, address)
where not exists (
  select 1 from public.branches b where lower(b.name) = lower(v.name)
);

-- Pastikan katalog layanan tersedia (harga per pasang).
insert into public.services (name, price, estimated_days_min, estimated_days_max, sort_order, is_active)
values
  ('Fast Cleaning', 35000, 1, 1, 1, true),
  ('Deep Cleaning', 60000, 2, 3, 2, true),
  ('Whitening Treatment', 55000, 2, 3, 3, true),
  ('Unyellowing Treatment', 75000, 3, 5, 4, true),
  ('Suede & Nubuck Care', 65000, 2, 3, 5, true),
  ('Leather Care', 70000, 2, 3, 6, true)
on conflict (name) do update set
  price = excluded.price,
  estimated_days_min = excluded.estimated_days_min,
  estimated_days_max = excluded.estimated_days_max,
  sort_order = excluded.sort_order,
  is_active = true;
