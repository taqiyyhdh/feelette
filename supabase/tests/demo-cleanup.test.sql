-- Test pembersihan tamu demo (DEMO-5): cleanup_demo_users() menghapus akun anonim berumur
-- > 3 hari beserta datanya, tidak menyentuh tamu baru dan pengguna biasa, dan tidak bisa
-- dipanggil klien. Semua di-rollback: pengguna fiktif dan data uji tidak tertinggal.
begin;

create extension if not exists pgtap with schema extensions;

select plan(13);

-- ---------- fixture (data fiktif) ----------

insert into auth.users (id, instance_id, aud, role, email, is_anonymous, created_at) values
  -- tamu lama: harus terhapus
  ('d1d1d1d1-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', null, true, now() - interval '4 days'),
  -- tamu baru: tetap ada
  ('d2d2d2d2-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', null, true, now() - interval '1 day'),
  -- pengguna biasa yang sudah lama: tidak pernah dihapus
  ('d3d3d3d3-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-lama@feelette.test', false, now() - interval '30 days');

insert into public.entries (id, user_id, title, mood, date_key) values
  ('d1d1d1d1-0000-0000-0000-0000000000e1', 'd1d1d1d1-0000-0000-0000-000000000001',
   'entri contoh tamu', 'senang', '2026-01-01'),
  ('d2d2d2d2-0000-0000-0000-0000000000e2', 'd2d2d2d2-0000-0000-0000-000000000002',
   'entri contoh tamu baru', 'biasa', '2026-01-01');

insert into public.tags (id, user_id, name) values
  ('d1d1d1d1-0000-0000-0000-0000000000a1', 'd1d1d1d1-0000-0000-0000-000000000001', 'kerja');

insert into public.entry_tags (entry_id, tag_id) values
  ('d1d1d1d1-0000-0000-0000-0000000000e1', 'd1d1d1d1-0000-0000-0000-0000000000a1');

-- hash bukan PIN asli; cukup untuk membuktikan barisnya ikut terhapus
insert into public.user_pins (user_id, pin_hash) values
  ('d1d1d1d1-0000-0000-0000-000000000001', 'hash-fiktif');

-- ---------- klien tidak bisa memanggil fungsi ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"d2d2d2d2-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":true}', true);
select throws_ok($$ select public.cleanup_demo_users() $$, '42501', null,
  'authenticated (termasuk tamu) tidak bisa memanggil cleanup_demo_users');

set local role anon;
select throws_ok($$ select public.cleanup_demo_users() $$, '42501', null,
  'anon tidak bisa memanggil cleanup_demo_users');

reset role;

-- ---------- pembersihan ----------

-- tamu lama lain yang kebetulan ada di proyek dev ikut terhitung
create temporary table expected_deleted as
  select count(*)::integer as n from auth.users
  where is_anonymous and created_at < now() - interval '3 days';

select ok((select n from expected_deleted) >= 1, 'fixture: ada tamu berumur > 3 hari');
select is(public.cleanup_demo_users(), (select n from expected_deleted),
  'cleanup_demo_users mengembalikan jumlah tamu lama yang dihapus');

select is((select count(*) from auth.users where id = 'd1d1d1d1-0000-0000-0000-000000000001'),
  0::bigint, 'tamu > 3 hari terhapus');
select is((select count(*) from public.profiles where user_id = 'd1d1d1d1-0000-0000-0000-000000000001'),
  0::bigint, 'profil tamu lama ikut terhapus');
select is((select count(*) from public.entries where user_id = 'd1d1d1d1-0000-0000-0000-000000000001'),
  0::bigint, 'entri tamu lama ikut terhapus');
select is((select count(*) from public.tags where user_id = 'd1d1d1d1-0000-0000-0000-000000000001'),
  0::bigint, 'tag tamu lama ikut terhapus');
select is((select count(*) from public.entry_tags where entry_id = 'd1d1d1d1-0000-0000-0000-0000000000e1'),
  0::bigint, 'entry_tags tamu lama ikut terhapus');
select is((select count(*) from public.user_pins where user_id = 'd1d1d1d1-0000-0000-0000-000000000001'),
  0::bigint, 'PIN tamu lama ikut terhapus');

select is((select count(*) from public.entries where user_id = 'd2d2d2d2-0000-0000-0000-000000000002'),
  1::bigint, 'tamu < 3 hari dan entrinya tetap ada');
select is((select count(*) from auth.users where id = 'd3d3d3d3-0000-0000-0000-000000000003'),
  1::bigint, 'pengguna biasa tidak pernah dihapus walau sudah lama');

-- ---------- jadwal ----------

select is((select schedule from cron.job where jobname = 'cleanup-demo-users'),
  '0 19 * * *', 'pg_cron menjalankan pembersihan setiap hari pukul 02.00 WIB');

select * from finish();
rollback;
