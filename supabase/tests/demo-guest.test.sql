-- Test DEMO-6: sesi tamu demo (is_anonymous di JWT) tidak pernah bisa membaca atau mengubah
-- data pemilik. Tamu tetap berperan `authenticated`, jadi yang menjaganya adalah RLS dan hak
-- fungsi yang sama dengan pengguna lain. Semua di-rollback: data uji tidak tertinggal.
begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- ---------- fixture (data fiktif) ----------

insert into auth.users (id, instance_id, aud, role, email, is_anonymous) values
  -- pemilik diary
  ('a7a7a7a7-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pemilik-fiktif@feelette.test', false),
  -- tamu demo
  ('97979797-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', null, true);

insert into public.entries (id, user_id, title, mood, date_key) values
  ('a7a7a7a7-0000-0000-0000-0000000000e1', 'a7a7a7a7-0000-0000-0000-000000000001',
   'entri fiktif pemilik', 'sedih', '2026-11-10'),
  ('97979797-0000-0000-0000-0000000000e2', '97979797-0000-0000-0000-000000000002',
   'entri contoh tamu', 'senang', '2026-12-01');

insert into public.tags (id, user_id, name) values
  ('a7a7a7a7-0000-0000-0000-0000000000a1', 'a7a7a7a7-0000-0000-0000-000000000001', 'rahasia');

insert into public.entry_tags (entry_id, tag_id) values
  ('a7a7a7a7-0000-0000-0000-0000000000e1', 'a7a7a7a7-0000-0000-0000-0000000000a1');

-- hash bukan PIN asli
insert into public.user_pins (user_id, pin_hash) values
  ('a7a7a7a7-0000-0000-0000-000000000001', 'hash-fiktif');

-- ---------- masuk sebagai tamu ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"97979797-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":true}', true);

-- kontrol: tamu tetap melihat datanya sendiri (test di bawah tidak lulus karena kosong semua)
select is((select count(*) from public.entries), 1::bigint, 'tamu hanya melihat 1 entri: miliknya');

-- membaca
select is((select count(*) from public.profiles where user_id = 'a7a7a7a7-0000-0000-0000-000000000001'),
  0::bigint, 'tamu tidak bisa membaca profil pemilik');
select is((select count(*) from public.entries where user_id = 'a7a7a7a7-0000-0000-0000-000000000001'),
  0::bigint, 'tamu tidak bisa membaca entri pemilik');
select is((select count(*) from public.tags where user_id = 'a7a7a7a7-0000-0000-0000-000000000001'),
  0::bigint, 'tamu tidak bisa membaca tag pemilik');
select is((select count(*) from public.entry_tags where entry_id = 'a7a7a7a7-0000-0000-0000-0000000000e1'),
  0::bigint, 'tamu tidak bisa membaca entry_tags pemilik');
select throws_ok($$ select * from public.user_pins $$, '42501', null,
  'tamu tidak bisa membaca user_pins');

-- fungsi
select is((select count(*) from public.calendar_month('2026-11-01')), 0::bigint,
  'kalender tamu tidak memuat entri pemilik');
select is((select total from public.monthly_recap('2026-11-01')), 0,
  'rekap tamu tidak menghitung entri pemilik');
select is(public.has_pin(), false, 'has_pin tamu tidak melihat PIN pemilik');

-- menulis
select throws_ok(
  $$ insert into public.entries (user_id, mood, date_key)
     values ('a7a7a7a7-0000-0000-0000-000000000001', 'senang', '2026-12-02') $$,
  '42501', null, 'tamu tidak bisa membuat entri atas nama pemilik');
select throws_ok(
  $$ insert into public.tags (user_id, name) values ('a7a7a7a7-0000-0000-0000-000000000001', 'tag-tamu') $$,
  '42501', null, 'tamu tidak bisa membuat tag atas nama pemilik');
select is_empty(
  $$ update public.entries set title = 'diubah tamu'
     where id = 'a7a7a7a7-0000-0000-0000-0000000000e1' returning id $$,
  'tamu tidak bisa mengubah entri pemilik');
select is_empty(
  $$ delete from public.entries where id = 'a7a7a7a7-0000-0000-0000-0000000000e1' returning id $$,
  'tamu tidak bisa menghapus entri pemilik');
select throws_ok(
  $$ update public.entries set user_id = 'a7a7a7a7-0000-0000-0000-000000000001'
     where id = '97979797-0000-0000-0000-0000000000e2' $$,
  '42501', null, 'tamu tidak bisa memindahkan entrinya ke pemilik');

-- ---------- kembali sebagai postgres: data pemilik utuh ----------

reset role;

select is(
  (select title from public.entries where id = 'a7a7a7a7-0000-0000-0000-0000000000e1'),
  'entri fiktif pemilik', 'entri pemilik masih ada dan tidak berubah');
select is(
  (select count(*) from public.entry_tags where entry_id = 'a7a7a7a7-0000-0000-0000-0000000000e1'),
  1::bigint, 'tag entri pemilik masih utuh');
select is(
  (select pin_hash from public.user_pins where user_id = 'a7a7a7a7-0000-0000-0000-000000000001'),
  'hash-fiktif', 'PIN pemilik tidak berubah');

select * from finish();
rollback;
