# Architecture — Feelette

Dokumen ini menjelaskan **struktur teknis**: stack, susunan folder, aturan lapisan, konfigurasi, dan deployment. Cara kerja fitur dan model data ada di `SYSTEM_DESIGN.md`. Urutan pengerjaan ada di `ROADMAP.md`.

---

## 1. Tech stack

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Framework | **Next.js (App Router) + TypeScript** | SSR + Server Actions dalam satu proyek; paling mulus di Vercel |
| UI | React Server Components + Client Components seperlunya | JS di klien kecil, cocok untuk HP |
| Styling | **Tailwind CSS v4** + CSS variables untuk token tema | Tema terang/malam/9 mood cukup diganti lewat atribut `data-*` |
| Font | `next/font/google`: Gochi Hand, Fraunces, Plus Jakarta Sans | Self-hosted, tanpa request ke Google saat runtime |
| Editor | **TipTap** (StarterKit + mark kustom `handwriting`) | Rich text ringan, menyimpan JSON |
| Backend | **Supabase**: Postgres, Auth (Google) | Relasional untuk rekap & pencarian, RLS untuk privasi, gratis |
| Akses data | `@supabase/supabase-js` + `@supabase/ssr` | Sesi pengguna di cookie, query dibatasi RLS |
| Tipe DB | `supabase gen types typescript` → `src/lib/supabase/types.ts` | Query bertipe tanpa ORM |
| Migrasi | **Supabase CLI** (`supabase/migrations/*.sql`) | SQL murni, termasuk RLS dan fungsi |
| Validasi | **Zod** | Satu skema untuk form dan Server Actions |
| Tanggal | `date-fns` + `@date-fns/tz` | Konversi ke WIB yang konsisten |
| PWA | Web App Manifest + service worker sederhana | Pasang ke layar utama, cache aset statis |
| Test | Vitest, pgTAP (`npm run test:db`, atau `supabase test db` bila ada Docker), Playwright, axe-core | Lihat SYSTEM_DESIGN §10 |
| Lint/format | ESLint + Prettier | |
| Hosting | **Vercel** (Hobby) | HTTPS, preview per branch, deploy otomatis dari GitHub |

> Catatan versi: di Next.js 16, file `middleware.ts` berganti nama menjadi `proxy.ts`. Dokumen ini memakai `proxy.ts`. Jika memakai versi lebih lama, namai `middleware.ts`.

---

## 2. Struktur folder

```
feelette/
├─ supabase/
│  ├─ config.jsonc             # dibuat Supabase CLI v3 (`npx supabase init`)
│  ├─ migrations/              # <timestamp>_init.sql, <timestamp>_pin.sql, <timestamp>_views.sql, ...
│  ├─ tests/                   # pgTAP: rls.test.sql, pin.test.sql, views.test.sql
│  └─ seed.sql                 # data lokal + akun e2e (hanya Supabase lokal; di feelette-dev akun e2e dibuat di dashboard)
├─ public/
│  ├─ icons/                   # ikon PWA 192/512/maskable + apple-touch-icon (dibuat scripts/generate-icons.mjs)
│  ├─ manifest.webmanifest
│  └─ sw.js                    # service worker: cache aset statis saja (/_next/static, /icons), bukan halaman/data
├─ scripts/
│  └─ generate-icons.mjs       # render ikon PWA dari motif logo lewat Chromium Playwright
├─ src/
│  ├─ app/
│  │  ├─ (auth)/
│  │  │  ├─ masuk/page.tsx
│  │  │  ├─ pin/buat/page.tsx
│  │  │  └─ kunci/page.tsx
│  │  ├─ (app)/                # semua halaman yang butuh login + PIN
│  │  │  ├─ layout.tsx         # kolom maks. 480 px
│  │  │  ├─ (tabs)/            # 4 layar tab: garis jahitan + navigasi bawah
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ page.tsx        # Tulis hari ini
│  │  │  │  ├─ kalender/page.tsx
│  │  │  │  ├─ arsip/page.tsx
│  │  │  │  └─ pengaturan/page.tsx
│  │  │  ├─ entri/             # tanpa navigasi bawah (sesuai mockup)
│  │  │  │  └─ [id]/{page.tsx, edit/page.tsx}
│  │  │  ├─ rekap/page.tsx
│  │  │  ├─ setahun-lalu/page.tsx
│  │  │  └─ pengaturan/ganti-pin/page.tsx
│  │  ├─ auth/callback/route.ts
│  │  ├─ api/
│  │  │  ├─ health/route.ts
│  │  │  ├─ export/route.ts            # (S)
│  │  │  └─ cron/cleanup-demo/route.ts # (fase 7)
│  │  ├─ layout.tsx            # <html data-theme>, font, metadata PWA
│  │  ├─ error.tsx
│  │  └─ not-found.tsx
│  ├─ features/
│  │  ├─ auth/                 # tombol Google, signOut
│  │  ├─ entries/              # actions.ts, queries.ts, schema.ts, components/
│  │  ├─ editor/               # TipTap + mark handwriting + autosave
│  │  ├─ mood/                 # constants.ts (MOODS, MOOD_GROUP), MoodGrid, MoodSheet, Motif
│  │  ├─ tags/
│  │  ├─ calendar/             # kalender, rekap, setahun lalu
│  │  ├─ archive/              # pencarian & filter
│  │  ├─ pin/                  # actions, cookie fl_unlock, Keypad, useAutoLock
│  │  ├─ settings/
│  │  └─ demo/                 # (fase 7) seedDemo, DemoBanner
│  ├─ components/ui/           # Button, IconButton, Sheet, Dialog, Toggle, Stitch, Chip, BottomNav, StatusCard
│  ├─ lib/
│  │  ├─ supabase/
│  │  │  ├─ server.ts          # createServerClient (cookies) + createProxyClient untuk proxy.ts
│  │  │  ├─ client.ts          # createBrowserClient
│  │  │  ├─ admin.ts           # klien secret key — HANYA untuk cron/skrip
│  │  │  └─ types.ts           # hasil generate
│  │  ├─ allowlist.ts          # isAllowedEmail (dipakai callback dan session.ts)
│  │  ├─ session.ts            # requireUser(), requireUnlockedUser()
│  │  ├─ unlock-cookie.ts      # sign/verify fl_unlock (Web Crypto HMAC)
│  │  ├─ date.ts               # todayWIB, toDateKeyWIB, monthRange
│  │  └─ env.ts                # validasi env dengan Zod
│  ├─ content/prompts.ts       # daftar prompt refleksi
│  ├─ styles/
│  │  ├─ globals.css           # @import "tailwindcss"; @theme
│  │  └─ tokens.css            # variabel terang, malam, 9 mood
│  └─ proxy.ts                 # refresh sesi + cek fl_unlock
├─ tests/
│  ├─ unit/
│  └─ e2e/
├─ docs/                       # PRD.md, SYSTEM_DESIGN.md, ARCHITECTURE.md, ROADMAP.md
│  └─ design/                  # mockup final: terang/ & malam/ (PNG + HTML) + README.md
├─ AGENTS.md
├─ vercel.json                 # region + cron (fase 7)
└─ .env.example
```

---

## 3. Lapisan & aturan dependensi

```
app/ (route, layout) ──► features/*/components ──► components/ui
        │                        │
        └──► features/*/queries  └──► features/*/actions
                     │                     │
                     └──► lib/supabase/server.ts, lib/session.ts ◄──┘
```

- `app/` hanya merangkai halaman. Query selalu lewat `features/*/queries.ts`, tidak langsung di `page.tsx`.
- `components/ui` tidak boleh mengimpor dari `features/`.
- `lib/supabase/admin.ts` (secret key) **hanya** boleh diimpor oleh `app/api/cron/*` dan skrip di `scripts/`. Pasang `import "server-only"` di file ini.
- Klien browser (`lib/supabase/client.ts`) hanya dipakai untuk `signInWithOAuth`. Sisanya lewat server.

---

## 4. Strategi rendering & state

| Halaman | Rendering | Catatan |
| --- | --- | --- |
| Kalender, rekap, setahun lalu, arsip, baca entri | Server Component, dinamis | Data per pengguna, tanpa cache publik |
| Tulis hari ini | Server Component + Client island (grid mood, prompt) | |
| Editor | Client Component (lazy) | Autosave via Server Action |
| Kunci / buat / ganti PIN | Client Component | Keypad + animasi titik |
| Masuk | Client Component | Tombol Google (+ tombol demo di fase 7) |

State klien hanya untuk UI sementara (sheet terbuka, draf editor, hitungan kunci otomatis), tanpa Redux/Zustand. Setelah mutasi, data diperbarui lewat `revalidatePath`.

Status muat dan performa (langkah 5.6):

- `loading.tsx` bertema (`PageSkeleton`: kerangka kartu dengan jahitan, tanpa spinner) ada di `(tabs)`, `rekap`, dan `setahun-lalu`. Di kalender, judul bulan dikirim lebih dulu; kalender dan rekap menyusul lewat `<Suspense>`.
- **Jangan memasang `loading.tsx` di `entri/[id]`** (atau segmen lain yang memanggil `notFound()`). Dengan streaming, status 200 sudah terkirim sebelum `notFound()` dipanggil, sehingga entri yang tidak ada tidak lagi menghasilkan 404 (AGENTS aturan 5). Ini dijaga test di `entry.spec.ts`.
- Komponen klien tidak boleh mengimpor `schema.ts` (zod) kecuali `import type`. Konstanta dan fungsi murni yang dibutuhkan klien diletakkan di `limits.ts` / `options.ts` / `weak-pin.ts`.
- Panel mood di beranda dan editor dimuat saat dibutuhkan (`next/dynamic` / `import()`). Fraunces tidak di-preload karena bukan font elemen LCP.

---

## 5. Tema di kode

```css
/* src/styles/tokens.css (ringkas) */
:root, [data-theme="light"] {
  --page: #F9D5E0; --card: #FFF6F9; --ink: #2A1F24; --accent: #AD2F63; /* ... */
}
[data-theme="dark"] {
  --page: #1F2140; --card: #2C2F55; --ink: #F4F1FA; --accent: #F5B9CF; /* ... */
}
[data-mood="cemas"] { --m-bg: #ECE6F5; --m-dot: #C9B8E6; --m-accent: #5E4390; }
[data-theme="dark"] [data-mood="cemas"] { --m-accent: #C9B8E6; }
/* ...8 mood lainnya, lihat SYSTEM_DESIGN §6 */
```

```css
/* src/styles/globals.css */
@import "tailwindcss";
@theme inline {
  --color-page: var(--page);
  --color-card: var(--card);
  --color-ink: var(--ink);
  --color-accent: var(--accent);
  --color-mood-bg: var(--m-bg);
  --color-mood-dot: var(--m-dot);
  --color-mood-accent: var(--m-accent);
  --font-hand: var(--font-gochi);
  --font-serif: var(--font-fraunces);
  --font-sans: var(--font-jakarta);
}
```

Komponen cukup memakai kelas seperti `bg-card text-ink border-ink font-hand`. **Dilarang** menulis hex langsung di komponen.

---

## 6. Konfigurasi (env)

| Variabel | Di mana | Wajib | Keterangan |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | klien + server | ya | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | klien + server | ya | kunci publishable (`sb_publishable_...`); kunci lain ditolak |
| `SUPABASE_SECRET_KEY` | server saja | saat klien admin dibuat | kunci secret (`sb_secret_...`), hanya untuk cron/skrip |
| `NEXT_PUBLIC_SITE_URL` | klien + server | ya | mis. `https://feelette.vercel.app`, untuk `redirectTo` OAuth |
| `ALLOWED_EMAILS` | server | ya | daftar email dipisah koma, mis. `kamu@gmail.com` (disimpan huruf kecil) |
| `PIN_COOKIE_SECRET` | server | ya | minimal 32 karakter acak, untuk tanda tangan `fl_unlock` |
| `CRON_SECRET` | server | tidak (fase 7) | melindungi `/api/cron/*` |
| `E2E_PASSWORD` | proses Playwright | hanya dev & CI | password akun fiktif `e2e@feelette.test`; tidak dibaca aplikasi, jangan diisi di produksi |
| `DEMO_ENABLED` | server | tidak, bawaan `false` | (fase 7) `true` untuk menampilkan tombol "coba demo"; dibaca di server saat merender `/masuk` |

`src/lib/env.ts` memvalidasi semuanya lewat `next.config.ts`: `npm run dev`, build, dan typecheck (`next typegen` memuat config) gagal jika variabel wajib kurang. Pesan galat hanya menyebut nama variabel, tidak pernah nilainya.

---

## 7. Lingkungan & deployment

### 7.1 Lingkungan

| Lingkungan | Next.js | Supabase | Login |
| --- | --- | --- | --- |
| Lokal | `npm run dev` | `supabase start` (Docker) **atau** proyek cloud `feelette-dev` | Google + email/password akun e2e |
| Preview | Vercel preview per branch | proyek `feelette-dev` | Google (URL preview didaftarkan) |
| Produksi | Vercel `main` | proyek `feelette` (region Singapore) | Google saja |

> Paket gratis Supabase membatasi 2 proyek aktif. Jika slotnya kurang, pakai Supabase lokal dengan Docker untuk dev, dan cloud hanya untuk produksi.

### 7.2 Setup sekali di awal

1. **Supabase:** buat proyek di region Singapore → aktifkan provider **Google** (isi Client ID & Secret dari Google Cloud Console) → **matikan provider Email** di produksi (aktif secara bawaan) → di *URL Configuration* isi *Site URL* (URL Vercel, bukan `localhost`) dan *Redirect URLs* (`<URL Vercel>/auth/callback`; di dev: `http://localhost:3000/auth/callback`). Bila *Site URL* masih bawaan, login berakhir di `localhost:3000/?code=...`.
2. **Google Cloud Console:** buat OAuth Client (Web application) → *Authorized redirect URI* = `https://<project>.supabase.co/auth/v1/callback`. Satu client boleh dipakai dev dan produksi (dua redirect URI). Cukup scope `email` dan `profile`.
3. **Migrasi:** `npx supabase db push --remote=<ref-produksi>`. Hak tabel ditulis eksplisit di migrasi, jadi tidak bergantung pada pengaturan *auto expose new tables* proyek.
4. **Vercel:** impor repo GitHub → isi env (§6) untuk Production (nilai produksi) dan Preview (nilai `feelette-dev`; tanpa env, build gagal di `validateEnv`) → region fungsi `sin1` dari `vercel.json`. Variabel `NEXT_PUBLIC_*` bertipe **Config**, sisanya **Secret**. `NEXT_PUBLIC_*` ditanam saat build, jadi setelah mengubahnya wajib *Redeploy*.
5. Login pertama kali dengan akun pemilik (pendaftaran masih harus aktif) → lalu **matikan pendaftaran pengguna baru** di Supabase Auth.

### 7.3 Alur rilis

```
branch feat/* ─► PR ─► Vercel Preview + CI (lint, typecheck, unit)
      └─► merge ke main ─► supabase db push (migrasi ke produksi) ─► Vercel deploy produksi
```

- CI (`.github/workflows/ci.yml`) berjalan di setiap PR dan push ke `main`: `npm ci` → lint → typecheck → unit test. Env wajib diisi nilai fiktif di workflow karena tidak ada langkah yang menghubungi Supabase. E2E dan `test:db` dijalankan lokal ke `feelette-dev` sebelum PR, karena butuh rahasia dev dan mengubah data uji bersama.
- Migrasi dijalankan **sebelum** deploy kode yang membutuhkannya. Migrasi harus kompatibel ke belakang (tambah kolom dulu, hapus belakangan).
- `supabase db push` bisa dijalankan manual dari laptop (`--remote=<ref-produksi>`), atau lewat GitHub Actions dengan `SUPABASE_ACCESS_TOKEN`. Akun Supabase dev dan produksi boleh terpisah: CLI sehari-hari login ke akun dev, dan ganti login sementara hanya saat push ke produksi.
- Smoke test setelah deploy: masuk, pastikan beranda tampil, lalu buat dan buka satu entri.

### 7.4 Operasional

| Hal | Cara |
| --- | --- |
| Backup | ekspor JSON dari aplikasi + `supabase db dump` mingguan ke penyimpanan pribadi |
| Log | Vercel Logs + Supabase Logs; isi entri tidak pernah dilog |
| Proyek dijeda | Jika tidak dipakai lebih dari seminggu, aktifkan lagi dari dashboard Supabase |
| Cron | (fase 7) Vercel Cron harian ke `/api/cron/cleanup-demo` |

---

## 8. Catatan keputusan (ADR singkat)

| # | Keputusan | Alternatif yang ditolak | Alasan |
| --- | --- | --- | --- |
| 1 | Supabase (Postgres) | Firestore | Kalender/rekap butuh agregasi SQL; full-text search bawaan; RLS |
| 2 | Vercel | VPS 1 GB | Tanpa beban RAM/build di VPS; HTTPS & preview gratis; VPS tetap untuk aplikasi lain |
| 3 | `supabase-js` tanpa ORM | Prisma | Query membawa JWT pengguna sehingga RLS benar-benar berlaku; Prisma terhubung sebagai role yang melewati RLS |
| 4 | Login Google saja + daftar izin email | Email/password, Auth.js | Tanpa kata sandi; dua lapis pembatasan akses |
| 5 | PIN sebagai lapis kedua, di-hash di Postgres | Hanya login | Sesi Google bertahan lama di HP; tabel PIN tak terbaca klien |
| 6 | `date_key` WIB disimpan | Hitung dari `entry_at` saat query | Query kalender & setahun lalu jadi sederhana dan konsisten |
| 7 | Token tema lewat CSS variables | Kelas Tailwind per mood | 9 mood × 2 mode tetap rapi; ganti tema tanpa JS |
| 8 | Foto entri ditunda ke setelah v1 | Foto di MVP (Supabase Storage) | MVP lebih cepat rilis; tanpa bucket, policy storage, dan kuota 1 GB untuk diurus; skema mudah ditambah kolom nanti |
| 9 | Hapus permanen | Soft delete | Sesuai harapan privasi; dialog sudah memperingatkan |
| 10 | Mode demo setelah rilis | Demo sejak awal | Fokus ke fitur inti dulu; RLS per pengguna sudah menyiapkan pondasinya |
