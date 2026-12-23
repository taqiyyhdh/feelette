-- Test hak akses tabel: aplikasi tidak boleh bergantung pada pengaturan "auto expose new tables"
-- proyek Supabase. Hak authenticated persis seperti migrasi grant_table_privileges, anon tanpa hak.
begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

select table_privs_are('public', 'profiles', 'authenticated', array['SELECT', 'UPDATE'],
  'authenticated hanya membaca dan mengubah profil');
select table_privs_are('public', 'entries', 'authenticated',
  array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'authenticated mengelola entri');
select table_privs_are('public', 'tags', 'authenticated',
  array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'authenticated mengelola tag');
select table_privs_are('public', 'entry_tags', 'authenticated',
  array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'authenticated mengelola tag entri');
select table_privs_are('public', 'user_pins', 'authenticated', '{}'::text[],
  'authenticated tidak punya hak di user_pins');

select table_privs_are('public', 'profiles', 'anon', '{}'::text[], 'anon tanpa hak di profiles');
select table_privs_are('public', 'entries', 'anon', '{}'::text[], 'anon tanpa hak di entries');
select table_privs_are('public', 'tags', 'anon', '{}'::text[], 'anon tanpa hak di tags');
select table_privs_are('public', 'entry_tags', 'anon', '{}'::text[], 'anon tanpa hak di entry_tags');
select table_privs_are('public', 'user_pins', 'anon', '{}'::text[], 'anon tanpa hak di user_pins');

select * from finish();
rollback;
