-- Hak akses tabel untuk Data API ditulis eksplisit, tidak bergantung pada pengaturan proyek
-- "auto expose new tables". Proyek produksi dibuat tanpa pengaturan itu, sehingga authenticated
-- ditolak (42501) meski policy RLS mengizinkan. RLS tetap membatasi baris per pengguna.
-- anon tidak butuh akses tabel; truncate/references/trigger tidak pernah dipakai klien.

revoke all on table public.profiles, public.entries, public.tags, public.entry_tags
  from anon, authenticated;

-- profil dibuat trigger handle_new_user (security definer) dan tidak pernah dihapus aplikasi
grant select, update on table public.profiles to authenticated;

grant select, insert, update, delete on table public.entries, public.tags, public.entry_tags
  to authenticated;
