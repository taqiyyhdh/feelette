-- Test RLS: pengguna B tidak bisa membaca atau mengubah data pengguna A (AGENTS aturan 1).
-- Semua berjalan dalam satu transaksi lalu di-rollback: pgTAP, pengguna fiktif, dan
-- data uji tidak tertinggal di database.
begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- ---------- fixture (data fiktif) ----------

insert into auth.users (id, instance_id, aud, role, email) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-a@feelette.test'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-b@feelette.test');

insert into public.entries (id, user_id, title, mood, date_key) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'entri fiktif a', 'senang', '2026-01-01'),
  ('bbbbbbbb-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   'entri fiktif b', 'sedih', '2026-01-01');

insert into public.tags (id, user_id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'tag-a'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', '22222222-2222-2222-2222-222222222222', 'tag-b');

insert into public.entry_tags (entry_id, tag_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b');

select is(
  (select count(*) from public.profiles
    where user_id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')),
  2::bigint,
  'trigger on_auth_user_created membuat profil untuk pengguna baru'
);

-- ---------- masuk sebagai pengguna B ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

-- kontrol: B tetap bisa melihat datanya sendiri (test di bawah tidak lulus karena kosong semua)
select is((select count(*) from public.entries), 1::bigint, 'B hanya melihat 1 entri: miliknya');
select is((select count(*) from public.entry_tags), 1::bigint, 'B hanya melihat 1 entry_tag: miliknya');

-- SELECT
select is((select count(*) from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'B tidak bisa membaca profil A');
select is((select count(*) from public.entries where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'B tidak bisa membaca entri A');
select is((select count(*) from public.tags where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'B tidak bisa membaca tag A');
select is((select count(*) from public.entry_tags where entry_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0::bigint, 'B tidak bisa membaca entry_tags A');

-- INSERT atas nama A
select throws_ok(
  $$ insert into public.profiles (user_id) values ('11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'B tidak bisa membuat profil atas nama A');
select throws_ok(
  $$ insert into public.entries (user_id, mood, date_key)
     values ('11111111-1111-1111-1111-111111111111', 'senang', '2026-01-02') $$,
  '42501', null, 'B tidak bisa membuat entri atas nama A');
select throws_ok(
  $$ insert into public.tags (user_id, name) values ('11111111-1111-1111-1111-111111111111', 'tag-baru') $$,
  '42501', null, 'B tidak bisa membuat tag atas nama A');
select throws_ok(
  $$ insert into public.entry_tags (entry_id, tag_id)
     values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b') $$,
  '42501', null, 'B tidak bisa menempelkan tag ke entri A');
select throws_ok(
  $$ insert into public.entry_tags (entry_id, tag_id)
     values ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a') $$,
  '42501', null, 'B tidak bisa memakai tag A di entrinya');

-- UPDATE data A (baris tidak terlihat, jadi tidak ada yang berubah)
select is_empty(
  $$ update public.profiles set display_name = 'diubah'
     where user_id = '11111111-1111-1111-1111-111111111111' returning user_id $$,
  'B tidak bisa mengubah profil A');
select is_empty(
  $$ update public.entries set title = 'diubah'
     where id = 'aaaaaaaa-0000-0000-0000-000000000001' returning id $$,
  'B tidak bisa mengubah entri A');
select is_empty(
  $$ update public.tags set name = 'diubah'
     where id = 'aaaaaaaa-0000-0000-0000-00000000000a' returning id $$,
  'B tidak bisa mengubah tag A');
select is_empty(
  $$ update public.entry_tags set tag_id = 'bbbbbbbb-0000-0000-0000-00000000000b'
     where entry_id = 'aaaaaaaa-0000-0000-0000-000000000001' returning entry_id $$,
  'B tidak bisa mengubah entry_tags A');
select throws_ok(
  $$ update public.entries set user_id = '11111111-1111-1111-1111-111111111111'
     where id = 'bbbbbbbb-0000-0000-0000-000000000001' $$,
  '42501', null, 'B tidak bisa memindahkan entrinya ke A');

-- DELETE data A (profil tidak pernah dihapus aplikasi, jadi authenticated tanpa hak delete)
select throws_ok(
  $$ delete from public.profiles where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'B tidak bisa menghapus profil A');
select is_empty(
  $$ delete from public.entries where id = 'aaaaaaaa-0000-0000-0000-000000000001' returning id $$,
  'B tidak bisa menghapus entri A');
select is_empty(
  $$ delete from public.tags where id = 'aaaaaaaa-0000-0000-0000-00000000000a' returning id $$,
  'B tidak bisa menghapus tag A');
select is_empty(
  $$ delete from public.entry_tags where entry_id = 'aaaaaaaa-0000-0000-0000-000000000001' returning entry_id $$,
  'B tidak bisa menghapus entry_tags A');

-- ---------- tanpa login (anon) ----------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- anon tidak punya hak tabel sama sekali (migrasi grant_table_privileges): ditolak, bukan hasil kosong
select throws_ok($$ select count(*) from public.entries $$, '42501', null, 'anon tidak bisa membaca entri');
select throws_ok($$ select count(*) from public.tags $$, '42501', null, 'anon tidak bisa membaca tag');

-- ---------- data A tetap utuh ----------

reset role;

select is((select title from public.entries where id = 'aaaaaaaa-0000-0000-0000-000000000001')::text,
  'entri fiktif a', 'judul entri A tidak berubah');
select is((select count(*) from public.tags where id = 'aaaaaaaa-0000-0000-0000-00000000000a' and name = 'tag-a'),
  1::bigint, 'tag A masih ada dan tidak berubah');
select is((select count(*) from public.entry_tags where entry_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1::bigint, 'entry_tags A masih ada');
select is((select count(*) from public.profiles
    where user_id = '11111111-1111-1111-1111-111111111111' and display_name is null),
  1::bigint, 'profil A masih ada dan tidak berubah');

select * from finish();
rollback;
