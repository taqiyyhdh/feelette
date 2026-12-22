-- Test fungsi kalender dan rekap: hanya mengembalikan data milik pemanggil (ROADMAP 4.1).
-- Semua berjalan dalam satu transaksi lalu di-rollback; data uji fiktif.
begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- ---------- fixture (data fiktif) ----------

insert into auth.users (id, instance_id, aud, role, email) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-a@feelette.test'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-b@feelette.test');

-- A: dua entri di 3 nov (yang terakhir sedih), satu entri di bulan lain
insert into public.entries (id, user_id, mood, date_key, entry_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'senang', '2026-11-03', '2026-11-03 02:00+00'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'sedih', '2026-11-03', '2026-11-03 10:00+00'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'senang', '2026-11-04', '2026-11-04 05:00+00'),
  ('aaaaaaaa-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'bahagia', '2026-11-30', '2026-11-30 12:00+00'),
  ('aaaaaaaa-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111',
   'senang', '2026-12-01', '2026-11-30 18:00+00'),
  ('bbbbbbbb-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   'berat', '2026-11-05', '2026-11-05 05:00+00');

insert into public.tags (id, user_id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'tag-x'),
  ('aaaaaaaa-0000-0000-0000-00000000000b', '11111111-1111-1111-1111-111111111111', 'tag-y'),
  ('aaaaaaaa-0000-0000-0000-00000000000c', '11111111-1111-1111-1111-111111111111', 'tag-z'),
  ('aaaaaaaa-0000-0000-0000-00000000000d', '11111111-1111-1111-1111-111111111111', 'tag-w'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', '22222222-2222-2222-2222-222222222222', 'tag-b');

-- tag-x 3×, tag-y 2×, tag-w dan tag-z 1× (seri diurutkan menurut nama), tag di luar bulan tidak dihitung
insert into public.entry_tags (entry_id, tag_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-00000000000a'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000b'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-00000000000b'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-00000000000c'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-00000000000d'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-00000000000c'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b');

-- ---------- masuk sebagai pengguna A ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- tanggal apa pun di dalam bulan menunjuk ke bulan yang sama
select is((select count(*) from public.calendar_month('2026-11-17')), 3::bigint,
  'kalender A: 3 hari berentri di november');
select is(
  (select mood::text || ' ' || entry_id from public.calendar_month('2026-11-01') where date_key = '2026-11-03'),
  'sedih aaaaaaaa-0000-0000-0000-000000000002',
  'kalender memakai mood dan id entri terakhir di hari itu');
select is((select count(*) from public.calendar_month('2026-11-30') where date_key = '2026-12-01'), 0::bigint,
  'entri bulan lain tidak ikut');

select is((select total from public.monthly_recap('2026-11-30')), 4, 'rekap A: 4 entri');
select is((select mood_counts from public.monthly_recap('2026-11-01')),
  '{"senang": 2, "sedih": 1, "bahagia": 1}'::jsonb, 'rekap A: jumlah per mood');
select is((select top_tags from public.monthly_recap('2026-11-01')),
  '[{"name": "tag-x", "count": 3}, {"name": "tag-y", "count": 2}, {"name": "tag-w", "count": 1}]'::jsonb,
  'rekap A: 3 tag teratas, seri diurutkan menurut nama');
select is((select date_keys from public.monthly_recap('2026-11-01')),
  '{2026-11-03,2026-11-04,2026-11-30}'::date[], 'rekap A: tanggal unik terurut');

select is((select total from public.monthly_recap('2026-10-01')), 0, 'bulan kosong: total 0');
select is((select top_tags from public.monthly_recap('2026-10-01')), '[]'::jsonb,
  'bulan kosong: tanpa tag');

-- ---------- masuk sebagai pengguna B ----------

select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is(
  (select count(*) from public.calendar_month('2026-11-01')
    where entry_id::text like 'aaaaaaaa-%'),
  0::bigint, 'B tidak melihat hari berentri milik A di kalender');
select is((select count(*) from public.calendar_month('2026-11-01')), 1::bigint,
  'kontrol: B hanya melihat 1 hari miliknya');
select is((select mood_counts from public.monthly_recap('2026-11-01')), '{"berat": 1}'::jsonb,
  'rekap B hanya menghitung entrinya sendiri');

-- ---------- tanpa login (anon) ----------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok($$ select * from public.calendar_month('2026-11-01') $$, '42501', null,
  'anon tidak boleh memanggil calendar_month');
select throws_ok($$ select * from public.monthly_recap('2026-11-01') $$, '42501', null,
  'anon tidak boleh memanggil monthly_recap');

select * from finish();
rollback;
