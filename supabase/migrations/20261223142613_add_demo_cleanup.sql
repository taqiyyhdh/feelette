-- Pembersihan tamu mode demo (DEMO-5, SYSTEM_DESIGN §4.5): akun anonim berumur > 3 hari
-- dihapus setiap hari oleh pg_cron di database. Tanpa route cron dan tanpa secret key.

create extension if not exists pg_cron with schema pg_catalog;

-- security definer: hanya pemilik fungsi (postgres) yang boleh menghapus baris auth.users.
-- Profil, entri, tag, entry_tags, dan user_pins ikut terhapus lewat on delete cascade
create function public.cleanup_demo_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
begin
  delete from auth.users
    where is_anonymous
      and created_at < now() - interval '3 days';
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

-- bukan fungsi API: hanya dijalankan jadwal pg_cron, tidak bisa dipanggil lewat RPC
revoke execute on function public.cleanup_demo_users() from public, anon, authenticated;

-- 19.00 UTC = 02.00 WIB. Memakai nama job: menjadwalkan ulang dengan nama sama menimpa, tidak ganda
select cron.schedule(
  'cleanup-demo-users',
  '0 19 * * *',
  $$select public.cleanup_demo_users()$$
);
