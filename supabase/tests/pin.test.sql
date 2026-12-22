-- Test PIN: aturan PIN lemah, batas percobaan, tabel tertutup untuk klien, dan
-- fungsi yang hanya bekerja pada PIN milik pemanggil (AGENTS aturan 6).
-- Semua di-rollback: pengguna fiktif dan PIN uji tidak tertinggal di database.
-- now() tetap selama satu transaksi, jadi sisa jeda selalu tepat 60/120 detik.
begin;

create extension if not exists pgtap with schema extensions;

select plan(47);

-- ---------- fixture (data fiktif) ----------

insert into auth.users (id, instance_id, aud, role, email) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-a@feelette.test'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pengguna-b@feelette.test');

select is((select relrowsecurity from pg_class where oid = 'public.user_pins'::regclass),
  true, 'RLS aktif di user_pins');
select is((select count(*) from pg_policies where schemaname = 'public' and tablename = 'user_pins'),
  0::bigint, 'user_pins tidak punya policy');

-- ---------- A membuat PIN ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is(public.has_pin(), false, 'A belum punya PIN');
select throws_ok($$ select public.set_pin('1234') $$, '22023', null, 'PIN 1234 ditolak');
select throws_ok($$ select public.set_pin('0000') $$, '22023', null, 'PIN 0000 ditolak');
select throws_ok($$ select public.set_pin('7777') $$, '22023', null, 'PIN satu angka berulang ditolak');
select throws_ok($$ select public.set_pin('25a0') $$, '22023', null, 'PIN berisi huruf ditolak');
select throws_ok($$ select public.set_pin('25801') $$, '22023', null, 'PIN lebih dari 4 digit ditolak');
select throws_ok($$ select public.set_pin(null) $$, '22023', null, 'PIN kosong ditolak');
select lives_ok($$ select public.set_pin('2580') $$, 'A membuat PIN');
select is(public.has_pin(), true, 'A sudah punya PIN');
select throws_ok($$ select public.set_pin('1357') $$, '23505', null,
  'set_pin tidak bisa menimpa PIN yang sudah ada');

-- ---------- tabel tertutup untuk klien ----------

select throws_ok($$ select * from public.user_pins $$, '42501', null, 'A tidak bisa membaca user_pins');
select throws_ok($$ update public.user_pins set failed_count = 0 $$, '42501', null,
  'A tidak bisa mengubah user_pins');
select throws_ok($$ delete from public.user_pins $$, '42501', null, 'A tidak bisa menghapus user_pins');
select throws_ok(
  $$ insert into public.user_pins (user_id, pin_hash) values ('22222222-2222-2222-2222-222222222222', 'x') $$,
  '42501', null, 'A tidak bisa menulis ke user_pins');

-- ---------- verifikasi dan batas percobaan ----------

select results_eq($$ select * from public.verify_pin('2580') $$,
  $$ values (true, null::integer) $$, 'PIN benar diterima');
select throws_ok($$ select * from public.verify_pin('25a0') $$, '22023', null,
  'masukan bukan 4 angka ditolak tanpa dihitung');
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, null::integer) $$, 'salah ke-1: belum dijeda');
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, null::integer) $$, 'salah ke-2: belum dijeda');
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, null::integer) $$, 'salah ke-3: belum dijeda');
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, null::integer) $$, 'salah ke-4: belum dijeda');
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, 60) $$, 'salah ke-5: retry_after terisi, jeda 60 detik');
select results_eq($$ select * from public.verify_pin('2580') $$,
  $$ values (false, 60) $$, 'selama jeda, PIN benar pun ditolak');

reset role;

select is((select failed_count from public.user_pins where user_id = '11111111-1111-1111-1111-111111111111'),
  5::smallint, 'percobaan selama jeda tidak ikut dihitung');
select ok((select pin_hash like '$2a$10$%' and pin_hash <> '2580'
    from public.user_pins where user_id = '11111111-1111-1111-1111-111111111111'),
  'PIN disimpan sebagai hash bcrypt, bukan teks asli');

-- jeda berakhir, lalu salah lagi
update public.user_pins set locked_until = now() - interval '1 second'
  where user_id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, 120) $$, 'salah ke-6 setelah jeda: jeda berlipat jadi 120 detik');

-- jeda berakhir, lalu PIN benar
reset role;
update public.user_pins set locked_until = now() - interval '1 second'
  where user_id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select results_eq($$ select * from public.verify_pin('2580') $$,
  $$ values (true, null::integer) $$, 'PIN benar setelah jeda berakhir diterima');

reset role;
select results_eq(
  $$ select failed_count, locked_until from public.user_pins
     where user_id = '11111111-1111-1111-1111-111111111111' $$,
  $$ values (0::smallint, null::timestamptz) $$, 'PIN benar mengosongkan hitungan salah dan jeda');

-- jeda tidak bertambah tanpa batas
update public.user_pins set failed_count = 99
  where user_id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select results_eq($$ select * from public.verify_pin('0852') $$,
  $$ values (false, 86400) $$, 'jeda paling lama 1 hari');
reset role;
update public.user_pins set failed_count = 0, locked_until = null
  where user_id = '11111111-1111-1111-1111-111111111111';

-- ---------- B tidak bisa menyentuh PIN A ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is(public.has_pin(), false, 'B tidak ikut melihat PIN A');
select throws_ok($$ select * from public.verify_pin('2580') $$, 'P0002', null,
  'B tanpa PIN tidak bisa memverifikasi PIN A');
select lives_ok($$ select public.reset_pin() $$, 'B menjalankan reset_pin');
select lives_ok($$ select public.set_pin('1357') $$, 'B membuat PIN miliknya sendiri');
select results_eq($$ select * from public.verify_pin('2580') $$,
  $$ values (false, null::integer) $$, 'PIN A tidak berlaku untuk B');

reset role;
select ok((select extensions.crypt('2580', pin_hash) = pin_hash
    from public.user_pins where user_id = '11111111-1111-1111-1111-111111111111'),
  'reset_pin dan set_pin dari B tidak mengubah PIN A');

-- ---------- A mengganti PIN ----------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select throws_ok($$ select * from public.change_pin('2580', '1111') $$, '22023', null,
  'ganti ke PIN lemah ditolak');
select results_eq($$ select * from public.change_pin('0852', '4826') $$,
  $$ values (false, null::integer) $$, 'ganti PIN dengan PIN lama yang salah ditolak');

reset role;
select is((select failed_count from public.user_pins where user_id = '11111111-1111-1111-1111-111111111111'),
  1::smallint, 'PIN lama yang salah saat ganti PIN ikut dihitung');
set local role authenticated;

select results_eq($$ select * from public.change_pin('2580', '4826') $$,
  $$ values (true, null::integer) $$, 'ganti PIN dengan PIN lama yang benar');
select results_eq($$ select * from public.verify_pin('4826') $$,
  $$ values (true, null::integer) $$, 'PIN baru berlaku');
select results_eq($$ select * from public.verify_pin('2580') $$,
  $$ values (false, null::integer) $$, 'PIN lama tidak berlaku lagi');

-- ---------- A lupa PIN ----------

select lives_ok($$ select public.reset_pin() $$, 'A menjalankan reset_pin');
select is(public.has_pin(), false, 'setelah reset_pin, A harus membuat PIN baru');

-- ---------- tanpa login (anon) ----------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok($$ select public.has_pin() $$, '42501', null, 'anon tidak bisa memanggil has_pin');
select throws_ok($$ select * from public.verify_pin('2580') $$, '42501', null,
  'anon tidak bisa memanggil verify_pin');
select throws_ok($$ select * from public.user_pins $$, '42501', null, 'anon tidak bisa membaca user_pins');

select * from finish();
rollback;
