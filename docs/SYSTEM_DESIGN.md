# System Design — Feelette

Dokumen ini menjelaskan **cara sistem bekerja**: model data, keamanan data (RLS), operasi server, alur penting, sistem tema, dan pengujian. Stack, struktur folder, dan deployment ada di `ARCHITECTURE.md`.

---

## 1. Gambaran umum

```
Browser (PWA, mobile-first)
   │ HTTPS
   ▼
Vercel ─ Next.js
   ├─ proxy.ts: refresh sesi Supabase + cek cookie PIN
   ├─ Server Components: baca data (kalender, arsip, rekap)
   ├─ Server Actions: tulis data (entri, mood, tag, PIN, pengaturan)
   └─ Route Handlers: /auth/callback, /api/export (S), /api/health
   │  @supabase/ssr (membawa JWT pengguna)
   ▼
Supabase
   ├─ Auth: Google OAuth (+ anonymous sign-in untuk demo, fase 7)
   └─ Postgres: tabel + Row Level Security + fungsi SQL
```

Prinsip:

- **Keamanan di database.** Setiap tabel memakai RLS `user_id = auth.uid()`. Bug di kode aplikasi pun tidak bisa membuka data milik orang lain.
- **Server-first.** Data dibaca di Server Components dan ditulis lewat Server Actions, dengan klien Supabase yang membawa sesi pengguna. Kunci *secret* (service role) hanya untuk skrip di `scripts/`, tidak pernah di request pengguna. Mode demo pun tidak memakainya: data contoh ditulis dengan sesi tamu, pembersihan berjalan di database lewat `pg_cron`.
- **Satu sumber kebenaran untuk "hari".** Tanggal dikonversi ke WIB di aplikasi lalu disimpan sebagai `date_key date`.

---

## 2. Model data

### 2.1 Relasi

```
auth.users 1 ── 1 profiles        (pengaturan)
auth.users 1 ── 1 user_pins       (hash PIN, tidak bisa dibaca klien)
auth.users 1 ── n entries n ── n tags   (lewat entry_tags)
```

### 2.2 Skema (migrasi SQL Supabase)

```sql
create extension if not exists pgcrypto;

create type mood as enum
  ('bahagia','senang','bersyukur','biasa','lelah','cemas','kesal','sedih','berat');
create type theme_mode as enum ('light','dark','system');
create type font_size  as enum ('small','medium','large');

-- Pengaturan per pengguna
create table profiles (
  user_id           uuid primary key references auth.users on delete cascade,
  display_name      text,
  mood_theme        boolean    not null default true,
  theme_mode        theme_mode not null default 'system',
  font_size         font_size  not null default 'medium',
  prompt_enabled    boolean    not null default true,
  reminder_time     time,                          -- WIB
  auto_lock_minutes smallint   not null default 1 check (auto_lock_minutes in (1,5,15)),
  is_demo           boolean    not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- PIN dipisah: tidak ada policy SELECT, hanya diakses lewat fungsi
create table user_pins (
  user_id      uuid primary key references auth.users on delete cascade,
  pin_hash     text not null,
  failed_count smallint not null default 0,
  locked_until timestamptz,
  updated_at   timestamptz not null default now()
);

create table entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        varchar(160),
  content      jsonb not null default '{}'::jsonb,   -- dokumen TipTap
  content_text text  not null default '',            -- teks polos untuk cari & hitung kata
  word_count   int   not null default 0,
  mood         mood  not null,
  weather      varchar(40),
  prompt_text  varchar(200),
  entry_at     timestamptz not null default now(),
  date_key     date not null,                        -- tanggal dalam WIB
  search       tsvector generated always as
                 (to_tsvector('simple', coalesce(title,'') || ' ' || content_text)) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index entries_user_date   on entries (user_id, date_key desc);
create index entries_user_entry  on entries (user_id, entry_at desc);
create index entries_user_mood   on entries (user_id, mood);
create index entries_search      on entries using gin (search);

create table tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       varchar(40) not null check (name ~ '^[a-z0-9-]{1,40}$'),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table entry_tags (
  entry_id uuid references entries on delete cascade,
  tag_id   uuid references tags    on delete cascade,
  primary key (entry_id, tag_id)
);
create index entry_tags_tag on entry_tags (tag_id);
```

Catatan:

- Konfigurasi full-text memakai `'simple'` karena Postgres tidak menyediakan kamus bahasa Indonesia. Pencarian tetap cocok per kata.
- `profiles` dibuat otomatis oleh trigger `on auth.users insert`.
- `updated_at` diperbarui oleh trigger `set_updated_at()`.
- Grup mood (positif/netral/berat) tidak disimpan, tapi dihitung dari konstanta `MOOD_GROUP` di kode dan di fungsi SQL.

### 2.3 Row Level Security

```sql
alter table profiles   enable row level security;
alter table user_pins  enable row level security;   -- tanpa policy = tidak bisa diakses klien
revoke all on table user_pins from anon, authenticated;  -- klien ditolak (42501), bukan hasil kosong
alter table entries    enable row level security;
alter table tags       enable row level security;
alter table entry_tags enable row level security;

create policy "own profile" on profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own entries" on entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own tags" on tags
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own entry_tags" on entry_tags
  for all using (exists (select 1 from entries e where e.id = entry_id and e.user_id = auth.uid()))
  with check (
    exists (select 1 from entries e where e.id = entry_id and e.user_id = auth.uid())
    and exists (select 1 from tags t where t.id = tag_id and t.user_id = auth.uid())
  );

-- hak tabel ditulis eksplisit: proyek baru bisa dibuat tanpa "auto expose new tables",
-- sehingga tanpa grant, authenticated ditolak meski policy mengizinkan
revoke all on table profiles, entries, tags, entry_tags from anon, authenticated;
grant select, update on table profiles to authenticated;
grant select, insert, update, delete on table entries, tags, entry_tags to authenticated;
```

### 2.4 Fungsi SQL

| Fungsi | Jenis | Kegunaan |
| --- | --- | --- |
| `set_pin(pin text)` | `security definer` | Membuat hash PIN (`crypt(pin, gen_salt('bf', 10))`) milik `auth.uid()`. Hanya membuat: jika PIN sudah ada, galat `23505`. Mengganti PIN lewat `change_pin` atau `reset_pin` |
| `verify_pin(pin text)` | `security definer` | Mengembalikan satu baris `(ok, retry_after)` dan mengelola `failed_count` / `locked_until`. `retry_after` = sisa jeda dalam detik, `null` bila tidak dijeda |
| `change_pin(old_pin text, new_pin text)` | `security definer` | Memeriksa PIN lama lewat `verify_pin` (ikut batas percobaan yang sama), lalu mengganti hash. Mengembalikan `(ok, retry_after)` |
| `has_pin()` | `security definer` | `true/false` untuk pengalihan ke `/pin/buat` |
| `reset_pin()` | `security definer` | Dipanggil saat "lupa PIN" setelah login ulang |
| `cleanup_demo_users()` | `security definer` | Fase 7 (DEMO-5): menghapus `auth.users` anonim berumur > 3 hari (data ikut terhapus lewat `on delete cascade`), mengembalikan jumlah yang dihapus. `execute` dicabut dari `public`, `anon`, `authenticated`; hanya dijalankan `pg_cron` (job `cleanup-demo-users`, `0 19 * * *` UTC = 02.00 WIB) |
| `calendar_month(month date)` | `security invoker` | `date_key, mood, entry_id` entri terakhir per hari (id untuk membuka entri saat tanggal diketuk) |
| `monthly_recap(month date)` | `security invoker` | satu baris `(total, mood_counts jsonb, top_tags jsonb, date_keys date[])`: jumlah entri, jumlah per mood, 3 tag teratas `[{name, count}]`, daftar `date_key` unik untuk streak. Grup positif/netral/berat dihitung di TS dari `mood_counts` (`MOOD_GROUP`) |

Semua fungsi `security definer` memakai `set search_path = ''` dengan nama lengkap (`public.user_pins`, `extensions.crypt`) dan hanya bekerja pada baris `auth.uid()`. Fungsi PIN hanya bisa dipanggil peran `authenticated`. `set_pin` dan `change_pin` juga menolak PIN lemah (§5) dengan galat `22023`, jadi aturan ini berlaku walau RPC dipanggil langsung. Fungsi `security invoker` tunduk pada RLS seperti query biasa, tetap memakai `set search_path = ''`, dan hanya bisa dipanggil peran `authenticated`.

Contoh `calendar_month`:

```sql
create function public.calendar_month(month date)
returns table (date_key date, mood public.mood, entry_id uuid)
language sql stable security invoker set search_path = '' as $$
  with bounds as (
    select month - (extract(day from month)::int - 1) as first_day
  )
  select distinct on (e.date_key) e.date_key, e.mood, e.id
  from public.entries e, bounds b
  where e.date_key >= b.first_day
    and e.date_key < (b.first_day + interval '1 month')::date
  order by e.date_key, e.entry_at desc, e.id desc;
$$;
```

---

## 3. Operasi aplikasi

### 3.1 Server Actions (tulis)

| Action | Input (Zod) | Hasil |
| --- | --- | --- |
| `createEntry` | `{ mood, title?, content?, tagIds?, entryAt?, promptText? }` | `{ id }` (dipanggil saat mood dipilih; entri tanpa tulisan tetap tersimpan sebagai catatan mood) |
| `updateEntry` | `{ id, updatedAt, force?, mood?, title?, content?, weather?, entryAt? }` | `{ updatedAt }` atau `{ conflict: true }` (update hanya bila `updated_at` masih sama; `force` = pilihan "timpa"; `entryAt` ikut menghitung ulang `date_key`). Ganti mood dari editor juga lewat sini, supaya ikut cek konflik dan draf offline (menggantikan `setEntryMood` dari langkah 3.1) |
| `deleteEntry` | `{ id }` | hapus baris entri (relasi `entry_tags` ikut terhapus lewat cascade), lalu redirect `/arsip` |
| `createTag` | `{ name }` | `{ id, name }` (idempoten per nama) |
| `setEntryTags` | `{ id, tagIds[] }` | `{ tagIds }` |
| `createPin` | `{ pin, confirm }` | `rpc('set_pin')` + set cookie `fl_unlock` |
| `unlockWithPin` | `{ pin, next }` | `rpc('verify_pin')` → set cookie + redirect `next`, atau `{ error, retryAfter }` |
| `checkPin` | `{ pin }` | langkah 1 ganti PIN: `rpc('verify_pin')` tanpa cookie |
| `changePin` | `{ oldPin, newPin, confirm }` | `rpc('change_pin')` → `/pengaturan?pin=diganti` |
| `keepUnlocked` | — | perpanjang `fl_unlock` selama pengguna aktif (`useAutoLock`) |
| `lockDiary` | `next` | hapus `fl_unlock` → `/kunci?next=` (kunci otomatis) |
| `forgotPin` | — | keluar + hapus `fl_unlock` + pasang penanda `fl_lupa_pin` (10 menit) → `/masuk?lupa=1` |
| `searchArchive` | `{ q, mood?, tag?, cursor? }` | baca, bukan tulis: pencarian kata dan "muat lebih banyak" di arsip. Lewat action supaya kata yang dicari tidak masuk URL (AGENTS aturan 4); filter mood/tag tetap di query string |
| `updateSettings` | sebagian dari `{ moodTheme, themeMode, fontSize, promptEnabled, reminderTime, autoLockMinutes }` (kunci lain ditolak) | `{ ok }`. `themeMode` ikut memasang cookie `fl_theme`; `autoLockMinutes` langsung menerbitkan ulang `fl_unlock` dengan ttl baru |
| `signOut` | — | `supabase.auth.signOut()` + hapus cookie `fl_unlock` |

Pola setiap action:

1. `const { supabase, user } = await requireUnlockedUser()`. Untuk action PIN, cukup `requireUser()`.
2. Validasi input dengan Zod.
3. Query lewat `supabase` milik pengguna (RLS otomatis berlaku). Jangan pernah mengirim `user_id` dari klien.
4. `revalidatePath(...)` untuk halaman yang terdampak.

### 3.2 Query (baca)

| Fungsi | Halaman | Ringkas |
| --- | --- | --- |
| `getTodayEntries()` | `/` | `date_key = todayWIB()` |
| `getEntry(id)` | `/entri/[id]` | entri + tag + id sebelum/sesudah (berdasarkan `entry_at`) |
| `getCalendar(month)` | `/kalender` | `rpc('calendar_month')` |
| `getMonthlyRecap(month)` | `/rekap`, kartu kalender | `rpc('monthly_recap')` + hitung streak di TS |
| `getOnThisDay(today)` | `/setahun-lalu`, kartu kalender | ambil tahun entri tertua, susun daftar `date_key` tanggal yang sama untuk tiap tahun sebelumnya (29 Feb hanya tahun kabisat), lalu `.in('date_key', keys)`; memakai index `(user_id, date_key)` |
| `searchEntries({ q, mood, tag, cursor })` | `/arsip` (`src/features/archive/queries.ts`) | `textSearch('search', q, { type: 'websearch', config: 'simple' })` + filter mood/tag (tag lewat embed kedua `filter:entry_tags!inner(tag_id)` supaya tag yang tampil tetap lengkap), urut `entry_at desc, id desc`, 20 per halaman dengan kursor `{ at, id }`. Mengembalikan `{ entries, nextCursor, monthCounts }`; `monthCounts` = jumlah entri per bulan yang tampil dengan filter yang sama |

**Streak** dihitung di TypeScript: ambil daftar `date_key` unik bulan itu, urutkan, lalu cari deret tanggal berurutan terpanjang.

### 3.3 Route Handlers

| Route | Fungsi |
| --- | --- |
| `/auth/callback` | tukar `code` → sesi, cek daftar izin email, `reset_pin` bila ada penanda `fl_lupa_pin`, arahkan ke `/pin/buat` atau `/kunci` |
| `/api/health` | `{ ok: true }` tanpa data pengguna |
| `/api/export` (S) | unduh JSON semua entri milik pengguna (`feelette-<tanggal WIB>.json`, `Cache-Control: no-store`). Isi: `{ app, version: 1, exportedAt, entries[] (lama → baru, tag sebagai nama, tanpa `user_id`), tags[] }` (`src/features/export/format.ts`). Dibaca per 1000 baris. Wajib sesi + PIN terbuka |

---

## 4. Alur penting

### 4.1 Login Google + daftar izin

```
/masuk ─ klik "masuk dengan Google"
   └─► supabase.auth.signInWithOAuth({ provider: 'google', redirectTo: SITE_URL/auth/callback })
         └─► Google ─► Supabase ─► /auth/callback?code=...
               ├─ exchangeCodeForSession(code)
               ├─ email ∉ ALLOWED_EMAILS ─► signOut() ─► /masuk?galat=akses
               ├─ has_pin() = false ─► /pin/buat
               └─ ─► /kunci
```

Dua lapis pembatasan:

1. **Supabase:** setelah akun pemilik terdaftar, matikan *Allow new users to sign up*. Akun Google baru tidak bisa membuat user. **Mulai fase 7, pengaturan ini dinyalakan lagi** karena login tamu (`signInAnonymously`) ikut ditolak (`422 signup_disabled`) bila sign up mati. Keputusan pemilik (2026-12-23): yang menjaga akses hanya lapis kedua. Akun Google asing yang mencoba masuk tetap tercatat di `auth.users` (dan `profiles` lewat trigger), tapi langsung dikeluarkan dan tidak pernah bisa membaca data siapa pun (RLS).
2. **Aplikasi:** `ALLOWED_EMAILS` (`hasAccess` di `lib/allowlist.ts`) dicek di `/auth/callback`, di `proxy.ts` pada setiap request, dan di `requireUser()`, sebagai pengaman jika pengaturan pertama terlewat. Akun yang ditolak dikeluarkan dengan `signOut({ scope: 'local' })`, yang menghapus cookie sebelum menghubungi Supabase. Proxy adalah tempat yang pasti bisa menghapus cookie; `requireUser()` yang dipanggil dari Server Component hanya bisa memblokir. Tamu demo (fase 7) dikenali dari `is_anonymous` di JWT dan dikecualikan dari pengecekan ini, hanya selama `DEMO_ENABLED` bernilai `true`.

### 4.2 Kunci PIN

Ada dua lapis sesi:

1. **Sesi Supabase**: cookie dari `@supabase/ssr`, diperbarui otomatis di `proxy.ts`.
2. **Status PIN terbuka**: cookie `fl_unlock` berisi `{ uid, exp, ttl }`, ditandatangani HMAC-SHA256 dengan `PIN_COOKIE_SECRET` (`src/lib/unlock-cookie.ts`), `httpOnly`, `sameSite=lax`, `secure` di produksi (dev memakai http). `ttl` = `auto_lock_minutes` × 60 detik, dibaca dari `profiles` saat PIN benar. Karena ikut ditandatangani, proxy bisa memperpanjang cookie tanpa query ke database.

```
Request ─► proxy.ts
            ├─ refresh sesi Supabase (getClaims)
            ├─ ada sesi, email ∉ ALLOWED_EMAILS ─► signOut ─► /masuk?galat=akses
            ├─ route publik (/masuk; /dev/* di luar produksi) ─► lanjut
            ├─ tidak ada user ─────────────────► /masuk
            ├─ route PIN (/kunci, /pin/buat) ─► lanjut
            ├─ fl_unlock tidak ada, kedaluwarsa, atau uid beda ─► hapus cookie ─► /kunci?next=<url>
            └─ OK ─► perpanjang fl_unlock (sliding, ttl), kecuali prefetch dan Server Action
```

- Matcher `proxy.ts` mengecualikan `/_next/*`, aset statis, `/api/health`, dan `/auth/callback`.
- Di route publik, akun yang ditolak tetap dikeluarkan, tetapi tidak dialihkan, supaya tidak terjadi putaran redirect. Redirect dari proxy selalu membawa cookie dan header anti-cache dari respons proxy, supaya cookie sesi basi ikut terhapus di browser.
- Bila verifikasi sesi gagal (termasuk karena jaringan), proxy memperlakukannya sebagai tanpa sesi (fail-closed).
- Parameter `next` disaring `safeNextPath` (`src/lib/safe-path.ts`) di halaman `/kunci` dan di `unlockWithPin`: hanya path di aplikasi ini, bukan `/kunci`, `/pin/buat`, atau `/masuk`. Selain itu, tujuan kembali ke `/`.
- `/kunci` mengarahkan ke `/pin/buat` bila `has_pin()` false. Proxy tidak memanggil `has_pin()`, jadi setiap request tidak perlu query ke database.
- Redirect dari proxy untuk Server Action (POST + header `next-action`) dikirim sebagai header `x-action-redirect`, bukan redirect HTTP: klien Next tidak bisa memakai redirect HTTP untuk action. Action-nya tidak dijalankan, lalu klien pindah halaman penuh ke tujuan. Perilaku ini dijaga test E2E di `tests/e2e/pin.spec.ts`, jadi periksa lagi saat memperbarui Next.
- Hook klien `useAutoLock` (dipasang di layout `(app)`) menghitung waktu tidak aktif. Sentuhan, ketikan, dan guliran dihitung aktif. Waktu di latar belakang dihitung tidak aktif dan diperiksa lagi saat tab terlihat (`visibilitychange`, `pageshow`). Selama aktif, action `keepUnlocked` memperpanjang cookie paling sering tiap setengah batas, supaya membaca lama tanpa pindah halaman tidak terkunci. Jika batas terlewati, action `lockDiary` menghapus cookie lalu mengarahkan ke `/kunci?next=<url>`.
- `verify_pin`: salah ke-5 → `locked_until = now() + 60s × 2^(n-5)`, maks. 1 hari. Selama jeda, PIN tidak diperiksa (yang benar pun ditolak) dan percobaan tidak dihitung. Benar → reset `failed_count`. Layar kunci dan ganti PIN menampilkan hitung mundur dari `retry_after` dan menonaktifkan keypad. Status jeda baru diketahui setelah mencoba: setelah muat ulang, keypad aktif lagi, dan percobaan berikutnya langsung mengembalikan sisa jeda tanpa dihitung.
- **Lupa PIN:** `forgotPin` (keluar + cookie penanda `fl_lupa_pin`, `httpOnly`, 10 menit) → login Google lagi → `/auth/callback` membaca dan menghapus penanda → `rpc('reset_pin')` → `/pin/buat`. Penanda dipakai, bukan `?lupa=1` di `redirectTo`, supaya daftar *Redirect URLs* Supabase tetap cukup berisi `/auth/callback` tanpa query. PIN lama baru dihapus setelah login Google berhasil.

### 4.3 Menulis dengan simpan otomatis

```
ketik ─► debounce 1.5 s ─► updateEntry(diff, updatedAt) ─► "tersimpan · 16.42"
                       └─ gagal / offline ─► simpan draf di localStorage (kunci: fl-draft-<id>)
                                            ─► kirim ulang saat event "online"
```

- Entri dibuat (`createEntry`) saat pengguna memilih mood atau mulai mengetik, supaya autosave selalu punya `id`.
- Konflik antar-tab: jika `updatedAt` di server lebih baru, tampilkan pilihan "muat versi terbaru" atau "timpa".
- `content_text` dan `word_count` dihitung di server dari JSON TipTap.
- Draf lokal dihapus setelah tersimpan, dan juga saat pengguna keluar.

### 4.4 Menentukan tema

```
profiles.theme_mode (light | dark | system) ─► cookie fl_theme ─► <html data-theme="light|dark">
profiles.mood_theme && halaman entri         ─► <div data-mood="cemas">
```

- `data-theme` dibaca dari cookie di server (`src/app/layout.tsx`), supaya tidak ada kedipan tema saat halaman dimuat. Untuk `system` (juga bila cookie belum ada), `<html>` dirender tanpa `data-theme` dan skrip inline kecil (`SYSTEM_THEME_SCRIPT` di `src/lib/theme.ts`) memasangnya dari `prefers-color-scheme` sebelum render. Komponen `SystemTheme` mengikuti perubahan preferensi perangkat selama halaman terbuka.
- Cookie `fl_theme` dipasang `updateSettings` dan disalin ulang dari `profiles.theme_mode` setiap PIN benar (`setUnlockCookie`), jadi pilihan tema terbawa ke perangkat lain.
- `<meta name="theme-color">` mengikuti tema yang sama (`generateViewport`); nilainya `THEME_COLOR` = `--page`, dijaga unit test.
- Ukuran huruf isi entri: `profiles.font_size` → `data-font-size` di layout `(app)` → variabel `--entry-text`/`--entry-leading` (`tokens.css`) yang dipakai `ENTRY_PROSE` di layar baca dan tulis.
- Semua warna memakai CSS variables (§6), jadi ganti tema tidak butuh re-render JavaScript.

### 4.5 Mode demo (fase 7)

```
/masuk ─ "coba demo" (tampil bila DEMO_ENABLED)
   └─► browser: supabase.auth.signInAnonymously()
         └─► server action: seedDemo() dengan sesi tamu (tunduk RLS)
               — profil is_demo=true, PIN 2468 lewat set_pin, ±20 entri contoh
               └─► /kunci (PIN demo ditampilkan)
pg_cron 02.00 WIB ─► cleanup_demo_users() ─► hapus auth user anonim berumur > 3 hari
                                          (data ikut terhapus lewat on delete cascade)
```

- `signInAnonymously` dipanggil dari browser, bukan dari server, supaya batas login tamu per IP dari Supabase berlaku per pengunjung, bukan per server Vercel.
- `seedDemo()` (`features/demo/actions.ts`) hanya untuk tamu, dan dilewati bila `has_pin()` sudah `true`. `insertDemoData()` (`features/demo/seed.ts`) menghapus dulu entri dan tag milik tamu itu (sisa seed yang gagal; tamu tanpa PIN belum pernah bisa membuka diary), lalu menulis tag, entri, `entry_tags`, `is_demo`, dan terakhir `set_pin`. Karena itu `has_pin() = true` berarti seed sudah lengkap. Entri dibentuk lewat `toEntryInsert` yang sama dengan `createEntry`; satu entri selalu "hari ini" supaya rekap bulan berjalan tidak kosong.
- Semua pengecekan tamu memakai `is_anonymous` dari JWT. Kolom `profiles.is_demo` hanya penanda data, karena kolom profil bisa diubah pemiliknya sendiri.
- `cleanup_demo_users()` bukan fungsi API: `execute` dicabut dari `public`, `anon`, dan `authenticated`, dan hanya dijalankan jadwal `pg_cron`.
- `DemoBanner` ("mode demo · data akan dihapus otomatis") dirender layout `(app)` dan `/kunci` bila `requireUser().user.isGuest`, jadi tampil di semua halaman tamu.
- Pembatasan untuk tamu: ekspor dimatikan (tombol disembunyikan dan `/api/export` menolak), "lupa PIN" disembunyikan (tamu tidak punya akun Google untuk masuk ulang) dan diganti teks PIN demo di `/kunci`. Tanpa CAPTCHA dan tanpa batas jumlah entri (lihat PRD §5.6).

---

## 5. Validasi & aturan bisnis

| Aturan | Nilai |
| --- | --- |
| PIN | tepat 4 digit; tolak `0000`, `1234`, `1111`–`9999` (satu angka berulang) |
| Judul | maks. 160 karakter |
| Isi | maks. ~50.000 karakter teks polos |
| Tag | 1–40 karakter `a-z0-9-`, disimpan tanpa `#`, maks. 10 tag per entri |
| Hapus | permanen |

---

## 6. Sistem tema (design tokens)

Diambil dari papan **Panduan tema** di mockup.

### 6.1 Tema dasar

| Token | Terang | Malam |
| --- | --- | --- |
| `--page` | `#F9D5E0` + pola titik putih | `#1F2140` + pola bintang |
| `--card` | `#FFF6F9` | `#2C2F55` |
| `--ink` | `#2A1F24` | `#F4F1FA` |
| `--body` | `#4A3440` | `#DDD8EE` |
| `--sub` | `#6B4A57` | `#C9C4E0` |
| `--accent` | `#AD2F63` | `#F5B9CF` |
| `--line` (garis tepi) | `#2A1F24` | `#C9C4E0` |
| `--dash` | `#D9A3B6` | `#5A5E96` |
| `--btn` / `--btn-text` | `#2A1F24` / `#FFF6F9` | `#F5B9CF` / `#1F2140` |
| `--danger` | `#A3261A` | `#EA8072` |
| `--danger-text` (teks tombol hapus) | `#FFFFFF` | `#1F2140` |
| `--danger-soft` / `--danger-ink` (lingkaran ikon dialog hapus) | `#FBE3D6` / `#A3261A` | `#FBE3D6` / `#A3261A` |
| `--divider` (garis putus antar baris) | `#E9B9CB` | `#4A4E86` |
| `--on-mood` (teks di atas pastel) | `#2A1F24` | `#2A1F24` |
| `--scrim` (latar di belakang panel/dialog) | `rgba(42,31,36,.45)` | `rgba(8,8,24,.62)` |
| `--switch-on` / `--switch-off` / `--switch-thumb` | `#EF6F9A` / `#F3E3EA` / `#FFFFFF` | `#F5B9CF` / `#3A3E6E` / `#FFFFFF` |
| `--logo-line` / `--logo-moon` (motif logo layar masuk) | `#2A1F24` / `#DCE8F5` | `#F5B9CF` / `#2C3A66` |
| `--google-badge` / `--google-badge-text` (lencana "G") | `#FFFFFF` / `#2A1F24` | `#FFFFFF` / `#2A1F24` |
| `--pin-dot` / `--pin-dot-empty` (titik PIN terisi / kosong) | `#EF6F9A` / `#D9789E` | `#F5B9CF` / `#8F8BB8` |
| `--key-line` (garis tombol angka PIN) | `#2A1F24` | `#4A4E86` |
| `--lock-moon` (isian bulan sabit layar kunci; garisnya `--logo-line`) | `#DCE8F5` | `#2C2F55` |
| `--dash-strong` (garis putus kartu prompt) | `#D9789E` | `#8F8BB8` |
| `--soft` (latar lembut tombol ↻ prompt dan chip editor) | `#F9D5E0` | `#3A3E6E` |
| `--paper-dot` / `--margin-line` (kertas bertitik dan garis margin editor) | `rgba(239,155,184,.35)` / `#EF9BB8` | `rgba(245,185,207,.18)` / `#8F5A7A` |
| `--weather-bg` / `--weather-ink` (chip cuaca) | `#DCEBF7` / `#2F4E78` | `#DCEBF7` / `#2F4E78` |
| `--mark-bg` (sorotan teks tebal di isi entri; teksnya `--on-mood`) | `#F9D5E0` | `#F9D5E0` |
| `--track` (latar bar per mood di rekap) | `#F3E3EA` | `#3A3E6E` |
| `--memory-bg` / `--memory-line` / `--memory-ink` (kartu "hari ini, setahun lalu" di kalender) | `#DCEBF7` / `#2F4E78` / `#1F3556` | `#2C3A66` / `#A9C6E8` / `#C9DAF2` |

Token di bawah garis `--danger` diambil dari mockup (dialog hapus, pengaturan, panel mood) saat membuat komponen dasar (langkah 0.4). Token logo dan lencana "G" diambil dari mockup masuk (langkah 1.1). Token PIN diambil dari mockup buat PIN, kunci, dan ganti PIN (langkah 2.2). Nilai lengkap ada di `src/styles/tokens.css`.

### 6.2 Tema mood

| Mood | Grup | `--m-bg` | `--m-dot` | `--m-accent` terang | `--m-accent` malam | Motif |
| --- | --- | --- | --- | --- | --- | --- |
| bahagia | positif | `#F7C6D6` | `#EF6F9A` | `#A02656` | `#EF6F9A` | bintang kilau |
| senang | positif | `#F9D5E0` | `#F7A8C2` | `#AD2F63` | `#F7A8C2` | bintang kilau |
| bersyukur | positif | `#FBF0CC` | `#F4D77A` | `#7A5C06` | `#F4D77A` | bunga daisy |
| biasa | netral | `#F6EEE6` | `#E3D3C3` | `#6E5848` | `#E3D3C3` | awan |
| lelah | netral | `#E3E9E1` | `#B5C4B1` | `#465946` | `#B5C4B1` | cangkir teh |
| cemas | berat | `#ECE6F5` | `#C9B8E6` | `#5E4390` | `#C9B8E6` | spiral |
| kesal | berat | `#FBE3D6` | `#F2A585` | `#9A4220` | `#F2A585` | coretan zigzag |
| sedih | berat | `#DCE8F5` | `#A9C6E8` | `#2F4E78` | `#A9C6E8` | bulan sabit |
| berat | berat | `#C9D4E6` | `#56719C` | `#26385E` | `#9DB3DA` | bulan + rintik |

Aturan pemakaian:

- **Terang:** latar halaman entri = `--m-bg`. Teks di atas warna pastel selalu `#2A1F24`.
- **Malam:** latar tetap `--page`. Garis tepi kartu, motif, dan aksen memakai `--m-accent` versi malam.
- Titik mood selalu disertai label atau motif.
- Teks putih hanya dipakai di atas titik mood `berat` (`#56719C`).
- Chip tag yang dipilih memakai latar `--m-bg` dengan teks `#2A1F24` (bukan teks berwarna seperti di mockup), supaya kontras ≥ 4,5:1 di semua mood.

Token mood tambahan (langkah 0.4):

| Token | Isi | Dipakai |
| --- | --- | --- |
| `--m-deep` | sama dengan `--m-accent` terang, **tidak berubah di malam** | motif dan aksen di atas ubin pastel (panel mood tetap pastel di malam) |
| `--m-tint` | bahagia `#FCE6EE`, senang `#FFF6F9`, bersyukur `#FFFBEA`, biasa `#FFFCF8`, lelah `#F6F9F5`, cemas `#F9F7FC`\*, kesal `#FEF7F3`\*, sedih `#F3F7FC`, berat `#F1F4FA` | isian motif; tombol di layar baca entri |
| `--m-surface` | terang `--m-bg` · malam `--card` | latar kartu bertema mood |
| `--m-line` | terang `--line` · malam `--m-accent` | garis tepi kartu bertema mood |
| `--m-motif-fill` | terang `--m-tint` · malam `--card` | isian motif di atas latar biasa |
| `--m-page` / `--m-card` / `--m-note` | terang `--m-bg` / `--m-tint` / `--m-bg` · malam `--page` / `--card` / `--soft` | halaman baca entri: latar halaman, kartu & tombol, kotak penyemangat (langkah 3.6) |
| `--m-note-text` | `--m-accent`, kecuali bahagia malam `#F592B4` | teks kotak penyemangat (kontras ≥ 4,5:1 di atas `--soft`, langkah 5.5) |
| `--m-on-dot` | `--on-mood`, kecuali berat `#FFFFFF` (kedua tema) | teks di atas titik mood: sel kalender, lencana mood di layar baca/editor/kenangan, kotak rekap (langkah 4.2, 5.5) |

\* Tidak ada di mockup; diturunkan dari `--m-bg` dicampur ±70% putih, sama seperti mood lain.

### 6.3 Tipografi

| Peran | Font | Pemakaian |
| --- | --- | --- |
| Judul & label | Gochi Hand | judul halaman, label mood, tombol utama, navigasi |
| Isi diary | Fraunces | judul dan isi entri |
| Antarmuka kecil | Plus Jakarta Sans | metadata, tanggal, deskripsi, input |

Ketiganya dari Google Fonts (lisensi OFL), dimuat lewat `next/font` agar self-hosted.

---

## 7. Penanganan error

| Situasi | Perilaku |
| --- | --- |
| Email tidak diizinkan | `/masuk` menampilkan "akun ini tidak punya akses ke feelette" |
| Validasi gagal | Pesan di bawah field, huruf kecil, ramah |
| Autosave gagal | Status "belum tersimpan · coba lagi", draf aman di perangkat |
| Entri tidak ada / bukan milik pengguna | 404 (RLS membuat keduanya terlihat sama) |
| PIN terkunci | Hitung mundur di layar kunci |
| Proyek Supabase dijeda | Halaman error bertema: "feelette sedang tidur, coba lagi sebentar" |
| Error server | `error.tsx` bertema dengan tombol "coba lagi"; detail hanya di log Vercel |

---

## 8. Keamanan & privasi

- **RLS di semua tabel** adalah lapis utama. Setiap migrasi baru wajib menyertakan policy.
- Kunci `SUPABASE_SECRET_KEY` hanya untuk skrip di `scripts/` dan tidak dibutuhkan mode demo. Kunci ini tidak pernah diimpor oleh kode yang bisa sampai ke klien.
- PIN di-hash di Postgres (`pgcrypto` bcrypt). Tabel `user_pins` tidak punya policy, sehingga tidak bisa dibaca dari klien.
- Cookie `fl_unlock` dan `fl_theme`: `httpOnly`, `secure` (di produksi), `sameSite=lax`.
- Tidak ada isi entri di log, URL, atau analytics. Query pencarian juga tidak dicatat.
- Header keamanan lewat `next.config`: `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`.
- Backup: Supabase Free tidak menyediakan Point-in-Time Recovery. Ekspor JSON (SET-4) ditambah `supabase db dump` mingguan ke penyimpanan pribadi.
- **Enkripsi isi entri (C):** ditunda karena membuat full-text search tidak bisa dipakai.

---

## 9. Performa

- Kalender, rekap, dan arsip adalah Server Components, jadi JavaScript di klien minimal.
- Editor TipTap di-lazy-load hanya di halaman editor.
- Ikon motif berupa SVG inline.
- Index `(user_id, date_key)` menutup kebutuhan kalender, rekap, dan setahun lalu. Index GIN untuk pencarian.
- Region Supabase dipilih **Singapore (ap-southeast-1)**, dan region fungsi Vercel diset `sin1` supaya dekat dengan pengguna di Indonesia.

---

## 10. Pengujian

| Lapisan | Alat | Yang diuji |
| --- | --- | --- |
| Unit | Vitest | `todayWIB`, `toDateKeyWIB`, streak, grup mood, ekstraksi teks TipTap, skema Zod |
| Database | SQL test pgTAP (`npm run test:db` ke proyek dev tanpa Docker; `supabase test db` bila ada Docker) | RLS: pengguna B tidak bisa membaca atau mengubah data pengguna A; fungsi PIN & batas percobaan |
| E2E | Playwright (viewport 390×844) | buat PIN → tulis → baca → hapus; kunci otomatis; ganti tema |
| Aksesibilitas | `@axe-core/playwright` | semua halaman MVP, mode terang dan malam |

Login Google tidak bisa diotomatisasi di E2E. Karena itu, **hanya di lingkungan lokal/test** (termasuk proyek cloud `feelette-dev`), provider email + kata sandi diaktifkan dengan satu akun uji (`e2e@feelette.test`, dibuat manual di dashboard dan ikut `ALLOWED_EMAILS` dev). Helper `tests/e2e/helpers/auth.ts` login dengan akun ini lalu memasang cookie sesi ke browser. Di produksi, provider ini selalu mati.
