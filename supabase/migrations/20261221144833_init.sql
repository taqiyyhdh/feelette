-- Skema awal feelette: profil, entri, tag (SYSTEM_DESIGN §2.2–2.3).
-- Tabel user_pins + fungsi PIN menyusul di migrasi langkah 2.1.

-- ---------- enum ----------

create type public.mood as enum
  ('bahagia', 'senang', 'bersyukur', 'biasa', 'lelah', 'cemas', 'kesal', 'sedih', 'berat');
create type public.theme_mode as enum ('light', 'dark', 'system');
create type public.font_size as enum ('small', 'medium', 'large');

-- ---------- tabel ----------

-- pengaturan per pengguna; dibuat otomatis oleh trigger on_auth_user_created
create table public.profiles (
  user_id           uuid primary key references auth.users on delete cascade,
  display_name      text,
  mood_theme        boolean           not null default true,
  theme_mode        public.theme_mode not null default 'system',
  font_size         public.font_size  not null default 'medium',
  prompt_enabled    boolean           not null default true,
  reminder_time     time,                                   -- WIB
  auto_lock_minutes smallint          not null default 1 check (auto_lock_minutes in (1, 5, 15)),
  is_demo           boolean           not null default false,
  created_at        timestamptz       not null default now(),
  updated_at        timestamptz       not null default now()
);

create table public.entries (
  id           uuid primary key default gen_random_uuid(),
  -- diisi database, tidak pernah dikirim dari klien (AGENTS aturan 3)
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        varchar(160),
  content      jsonb not null default '{}'::jsonb,   -- dokumen TipTap
  content_text text  not null default '',            -- teks polos untuk cari & hitung kata
  word_count   int   not null default 0,
  mood         public.mood not null,
  weather      varchar(40),
  prompt_text  varchar(200),
  entry_at     timestamptz not null default now(),
  date_key     date not null,                        -- tanggal dalam WIB
  -- 'simple' karena Postgres tidak punya kamus bahasa Indonesia
  search       tsvector generated always as
                 (to_tsvector('simple', coalesce(title, '') || ' ' || content_text)) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index entries_user_date  on public.entries (user_id, date_key desc);
create index entries_user_entry on public.entries (user_id, entry_at desc);
create index entries_user_mood  on public.entries (user_id, mood);
create index entries_search     on public.entries using gin (search);

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       varchar(40) not null check (name ~ '^[a-z0-9-]{1,40}$'),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.entry_tags (
  entry_id uuid references public.entries on delete cascade,
  tag_id   uuid references public.tags    on delete cascade,
  primary key (entry_id, tag_id)
);
create index entry_tags_tag on public.entry_tags (tag_id);

-- ---------- trigger ----------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger entries_set_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

-- security definer: pengguna baru belum punya hak menulis ke profiles saat baris auth dibuat
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- fungsi trigger tidak boleh dipanggil langsung lewat API
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- row level security ----------
-- (select auth.uid()) dievaluasi sekali per query, bukan per baris

alter table public.profiles   enable row level security;
alter table public.entries    enable row level security;
alter table public.tags       enable row level security;
alter table public.entry_tags enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own entries" on public.entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own tags" on public.tags
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- entri dan tag yang dihubungkan harus sama-sama milik pengguna
create policy "own entry_tags" on public.entry_tags
  for all to authenticated
  using (
    exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
    and exists (select 1 from public.tags t where t.id = tag_id and t.user_id = (select auth.uid()))
  );
