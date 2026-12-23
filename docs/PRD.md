# PRD — Feelette

> **feelette — palet perasaanmu ✦**
> Diary pribadi dengan tema yang ikut berubah sesuai mood. Nama: *feel* + *palette*, dibaca "fii-LET".
> Status: **v1.2** · Terakhir diperbarui: 21 Desember 2026 (fitur foto ditunda ke setelah v1)
> Referensi desain: `docs/design/` (PNG + HTML setiap layar). Sumber aslinya kanvas *Mockup Feelette dan Langkah*, halaman **Final · terang** dan **Final · malam**
> Urutan pengerjaan per fase dan per commit: lihat `docs/ROADMAP.md`

---

## 1. Ringkasan

Feelette adalah aplikasi web (mobile-first, bisa dipasang sebagai PWA) untuk menulis diary harian. Setiap entri punya **satu dari 9 mood**, dan tampilan entri berganti warna serta motif sesuai mood tersebut. Hari yang berat jadi terasa "ditemani", tidak dipaksa ceria.

Aplikasi ini dipakai oleh **satu pemilik** (single-user) dan juga menjadi **proyek portofolio fullstack**. Karena itu, kualitas kode, desain, dan dokumentasi sama pentingnya dengan fiturnya.

### Masalah yang diselesaikan

| Masalah | Solusi di Feelette |
| --- | --- |
| Diary di aplikasi catatan biasa terasa datar dan cepat ditinggalkan | Tema per mood, prompt refleksi harian, tampilan ala scrapbook |
| Sulit melihat pola perasaan dari waktu ke waktu | Kalender mood, rekap bulanan, "hari ini, setahun lalu" |
| Diary sangat pribadi | Login Google khusus email yang diizinkan + kunci PIN + kunci otomatis |
| Menulis malam hari menyilaukan | Tema malam yang tetap mempertahankan warna mood |

---

## 2. Tujuan dan metrik keberhasilan

| Tujuan | Metrik | Target |
| --- | --- | --- |
| Kebiasaan menulis | Hari dengan ≥ 1 entri dalam 30 hari setelah rilis | ≥ 20 hari |
| Menulis terasa ringan | Waktu dari buka aplikasi sampai entri tersimpan | < 60 detik untuk entri singkat |
| Data aman | Diary terbuka tanpa PIN setelah kunci otomatis | 0 kejadian |
| Data aman | Akun Google di luar daftar izin berhasil masuk | 0 kejadian |
| Kualitas portofolio | Lighthouse (mobile) Performance & Accessibility | ≥ 90 |
| Kualitas portofolio | Repo publik dengan README, dokumen ini, dan demo live | Tersedia saat rilis |

---

## 3. Pengguna

**Persona utama:** pemilik aplikasi. Menulis di HP (terutama malam hari), sesekali membaca ulang di laptop. Menginginkan ruang yang privat, cantik, dan tidak menghakimi.

**Tamu demo (fase 7, setelah rilis):** HRD atau pengunjung portofolio yang ingin mencoba aplikasi tanpa akun. Data tamu terpisah dari data pemilik.

**Bukan target:** multi-user publik, berbagi entri, fitur sosial.

---

## 4. Ruang lingkup

Prioritas memakai **MoSCoW**: **M** = Must (wajib MVP), **S** = Should (MVP bila waktu cukup), **C** = Could (nanti), **W** = Won't (tidak dibuat sekarang).

### 4.1 Halaman MVP (sesuai mockup Final)

| # | Halaman | Route | Prioritas |
| --- | --- | --- | --- |
| 1 | Masuk (tombol Google) | `/masuk` | M |
| 2 | Buat PIN (pertama kali) | `/pin/buat` | M |
| 3 | Kunci PIN | `/kunci` | M |
| 4 | Tulis hari ini (beranda) | `/` | M |
| 5 | Editor menulis (layar penuh) | `/entri/[id]/edit` (entri dibuat saat mood dipilih; tanpa `/entri/baru`) | M |
| 6 | Baca entri (tema ikut mood) | `/entri/[id]` | M |
| 7 | Panel pilih mood & tag (bottom sheet) | komponen | M |
| 8 | Dialog hapus entri | komponen | M |
| 9 | Kalender mood | `/kalender?bulan=YYYY-MM` | M |
| 10 | Rekap bulanan | `/rekap?bulan=YYYY-MM` | M |
| 11 | Hari ini, setahun lalu | `/setahun-lalu` | M |
| 12 | Arsip + pencarian & filter | `/arsip` | M |
| 13 | Pengaturan | `/pengaturan` | M |
| 14 | Ganti PIN | `/pengaturan/ganti-pin` | M |

Setiap halaman dibuat dalam **tema terang dan malam**.

### 4.2 Di luar MVP

| Fitur | Prioritas | Fase |
| --- | --- | --- |
| Foto pada entri (1 foto/entri, Supabase Storage), ditunda dari MVP | C | setelah v1 |
| Ekspor JSON | S | 5 |
| **Mode demo** (tombol "coba demo", login tamu, data contoh, pembersihan otomatis) | S | 7, setelah rilis |
| Notifikasi pengingat menulis (web push) | C | — |
| Kelola tag (ubah nama, warna, hapus) | C | — |
| Login sidik jari (WebAuthn/passkey) | C | — |
| Onboarding 2–3 layar | C | — |
| Ekspor PDF | C | — |
| Enkripsi isi entri di level aplikasi | C | — |
| Multi-user publik, berbagi, sinkronisasi offline penuh | W | — |

---

## 5. Kebutuhan fungsional

Kode ID dipakai di ROADMAP, issue GitHub, dan pesan commit.

### 5.1 Autentikasi & keamanan (AUTH)

- **AUTH-1 (M)** Masuk **hanya dengan akun Google** (Supabase Auth, OAuth). Tidak ada email/kata sandi.
- **AUTH-2 (M)** Hanya email yang ada di daftar `ALLOWED_EMAILS` yang boleh masuk. Email lain langsung dikeluarkan dengan pesan "akun ini tidak punya akses ke feelette". Setelah akun pemilik terdaftar, pendaftaran pengguna baru dimatikan di pengaturan Supabase Auth.
- **AUTH-3 (M)** Setelah login pertama, pengguna wajib membuat PIN 4 digit (dua langkah: masukkan → ulangi).
- **AUTH-4 (M)** Setiap membuka aplikasi, atau setelah tidak aktif selama *kunci otomatis* (default 1 menit, pilihan 1/5/15 menit), tampil layar **Kunci PIN**.
- **AUTH-5 (M)** Salah PIN 5 kali berturut-turut → jeda 60 detik. Jeda berlipat dua bila terus salah.
- **AUTH-6 (M)** "Lupa PIN" → keluar → masuk ulang dengan Google → PIN lama dihapus → buat PIN baru.
- **AUTH-7 (M)** Ganti PIN: PIN lama → PIN baru → ulangi.
- **AUTH-8 (M)** Keluar (logout) dari Pengaturan.

### 5.2 Menulis entri (ENT)

- **ENT-1 (M)** Beranda menampilkan tanggal hari ini, prompt refleksi harian, grid 9 mood, pratinjau entri hari ini, dan tombol *simpan entri*.
- **ENT-2 (M)** Prompt diambil dari daftar statis secara deterministik per tanggal. Tombol ↻ mengganti prompt secara acak.
- **ENT-3 (M)** Satu hari boleh punya lebih dari satu entri.
- **ENT-4 (M)** Field entri: judul (opsional), isi rich text, mood (wajib), tag (0..n), waktu entri (default sekarang, bisa diubah), cuaca (opsional, teks pendek).
- **ENT-5 (M)** Format teks di editor: tebal, miring, daftar berpoin, dan **"Aa"** (gaya tulisan tangan, font Gochi Hand).
- **ENT-6 (M)** Simpan otomatis 1,5 detik setelah berhenti mengetik. Status "tersimpan · HH.MM" tampil di header.
- **ENT-7 (M)** Jika jaringan putus, draf disimpan di perangkat dan dikirim ulang saat online.
- **ENT-8 (M)** Jumlah kata dihitung dan ditampilkan.
- **ENT-9 (M)** Hapus entri memakai dialog konfirmasi. Penghapusan bersifat **permanen**.

### 5.3 Mood & tema (MOOD)

- **MOOD-1 (M)** Tersedia 9 mood dalam 3 kelompok:

  | Kelompok | Mood |
  | --- | --- |
  | Positif | bahagia, senang, bersyukur |
  | Netral | biasa, lelah |
  | Berat | cemas, kesal, sedih, berat |

- **MOOD-2 (M)** Setiap mood punya warna latar, warna titik, warna aksen, dan motif (SYSTEM_DESIGN §6).
- **MOOD-3 (M)** Jika "tema ikut mood" aktif, layar baca entri memakai tema mood entri itu. Jika nonaktif, semua layar memakai tema dasar (pink).
- **MOOD-4 (M)** Pilihan tampilan: **terang**, **malam**, atau **ikuti sistem**. Di tema malam, warna mood tampil lewat garis tepi, motif, dan aksen, bukan latar penuh.
- **MOOD-5 (M)** Panel pilih mood (bottom sheet) berisi grid 3×3 mood dan daftar tag. Tag baru bisa dibuat langsung dari panel.

### 5.4 Melihat kembali (VIEW)

- **VIEW-1 (M)** Kalender bulanan menampilkan warna mood per tanggal. Jika satu hari punya beberapa entri, yang tampil adalah mood entri terakhir. Hari ini ditandai cincin. Mengetuk tanggal membuka entri hari itu.
- **VIEW-2 (M)** Kartu rekap di kalender: bar positif / netral / berat.
- **VIEW-3 (M)** Rekap bulanan: jumlah entri, streak menulis terpanjang di bulan itu, mood terbanyak, jumlah per mood, dan 3 tag teratas.
- **VIEW-4 (M)** "Hari ini, setahun lalu": entri pada tanggal dan bulan yang sama di tahun-tahun sebelumnya. Setiap kartu memakai tema mood entri itu.
- **VIEW-5 (M)** Arsip: entri terbaru dikelompokkan per bulan, dengan pencarian kata (judul + isi), filter mood dan filter tag.
- **VIEW-6 (M)** Baca entri punya navigasi ke entri sebelumnya dan berikutnya.

### 5.5 Pengaturan (SET)

- **SET-1 (M)** Tampilan: tema ikut mood (on/off), tema (terang/malam/sistem), ukuran huruf (kecil/sedang/besar).
- **SET-2 (M)** Keamanan: ganti PIN, kunci otomatis (1/5/15 menit).
- **SET-3 (M)** Menulis: jam pengingat (disimpan saja dulu, notifikasi menyusul), prompt harian on/off.
- **SET-4 (S)** Ekspor semua entri ke JSON.
- **SET-5 (M)** Akun: email Google (baca saja) dan tombol keluar.

### 5.6 Mode demo (DEMO, fase 7)

- **DEMO-1 (S)** Halaman masuk menampilkan tombol **"coba demo"** di bawah tombol Google.
- **DEMO-2 (S)** Tombol demo membuat sesi tamu (Supabase anonymous sign-in, dibatasi bawaan Supabase per alamat IP) dan mengisi ±20 entri contoh dengan berbagai mood selama 2 bulan terakhir.
- **DEMO-3 (S)** Tamu bisa mencoba semua fitur, kecuali ekspor. PIN demo sudah terisi (`2468`) dan ditampilkan di layar kunci.
- **DEMO-4 (S)** Spanduk kecil "mode demo · data akan dihapus otomatis" tampil di setiap halaman.
- **DEMO-5 (S)** Akun tamu beserta datanya dihapus otomatis setelah 3 hari (jadwal harian di database).
- **DEMO-6 (S)** Tamu tidak pernah bisa membaca data pemilik (dijamin oleh RLS).

Mode demo sengaja dibuat sederhana: tanpa CAPTCHA dan tanpa batas jumlah entri per tamu. Pembuatan akun tamu sudah dibatasi Supabase, dan akun tamu terhapus dalam 3 hari. CAPTCHA ditambahkan bila ada penyalahgunaan.

---

## 6. Kebutuhan non-fungsional

| Area | Kebutuhan |
| --- | --- |
| Privasi | Semua route kecuali `/masuk` dan `/auth/callback` wajib sesi login **dan** status PIN terbuka. Semua tabel dilindungi **Row Level Security** berdasarkan `auth.uid()`. Isi entri tidak pernah ditulis ke log. |
| Zona waktu | Semua "hari" dihitung dalam **Asia/Jakarta (WIB)**, disimpan sebagai kolom `date_key` bertipe `date`. |
| Performa | LCP < 2,5 detik di 4G. JS halaman awal ≤ 200 KB (gzip). |
| Aksesibilitas | Kontras ≥ 4.5:1, target sentuh ≥ 44 px, navigasi keyboard, label ARIA pada tombol ikon, mood tidak dibedakan hanya lewat warna. |
| Responsif | Mobile-first 360–430 px. Di desktop tampil sebagai kolom tengah maks. 480 px. |
| PWA | Bisa dipasang ke layar utama HP, dengan ikon dan warna sesuai tema. |
| Bahasa | Antarmuka berbahasa Indonesia, huruf kecil, nada hangat dan tidak menghakimi. |
| Biaya | Berjalan di paket gratis Vercel (Hobby) dan Supabase (Free). |

---

## 7. Alur utama

1. **Pertama kali:** `/masuk` → "masuk dengan Google" → `/auth/callback` (cek daftar izin) → `/pin/buat` → `/`
2. **Menulis harian:** buka aplikasi → `/kunci` → PIN benar → `/` → pilih mood → *layar penuh* → tulis (tersimpan otomatis) → *selesai* → `/entri/[id]` tampil dengan tema mood
3. **Melihat pola:** `/kalender` → *rekap mood* → `/rekap`, atau *hari ini, setahun lalu*
4. **Mencari entri lama:** `/arsip` → ketik kata / pilih filter → buka entri
5. **Hapus:** `/entri/[id]` → ikon tong sampah → dialog → *hapus* → `/arsip`
6. **Demo (fase 7):** `/masuk` → "coba demo" → `/kunci` (PIN demo terlihat) → jelajahi aplikasi

---

## 8. Asumsi & keputusan

- Stack: **Next.js (App Router, TypeScript) + Supabase (Postgres, Auth Google)**, deploy di **Vercel**. Detail di ARCHITECTURE.md.
- Feelette dan aplikasi **Langkah** (life planner) adalah dua aplikasi terpisah. Dokumen ini hanya untuk Feelette.
- Inspirasi visual hanya berupa suasana (palet pink, huruf kecil, garis jahitan). **Tidak** memakai aset, judul, logo, atau tulisan milik album mana pun.
- Paket gratis Supabase menjeda proyek yang terlalu sedikit aktivitasnya dalam seminggu. Karena dipakai menulis hampir setiap hari, risiko ini kecil. Jika terjadi, proyek bisa diaktifkan lagi dari dashboard tanpa kehilangan data.

## 9. Pertanyaan terbuka

- [ ] Nama domain untuk demo (subdomain `*.vercel.app` atau domain sendiri)?
- [ ] Apakah slot proyek gratis Supabase masih tersedia (maks. 2 proyek aktif)?
- [ ] Pengembangan lokal memakai Supabase CLI + Docker, atau proyek Supabase terpisah untuk dev?

## 10. Fase

Ringkasan saja. Langkah dan rencana commit lengkap ada di `docs/ROADMAP.md`.

| Fase | Isi | Selesai bila |
| --- | --- | --- |
| 0. Fondasi | Repo, tooling, token tema, komponen dasar, Supabase + skema + RLS | Layout terang/malam tampil, migrasi jalan |
| 1. Autentikasi | Login Google, daftar izin email, proxy sesi, keluar | Hanya email yang diizinkan bisa masuk |
| 2. PIN | Buat/kunci/ganti PIN, kunci otomatis, batas percobaan | Semua route terlindungi PIN |
| 3. Menulis | Beranda, editor + autosave, panel mood & tag, baca entri, hapus | Bisa menulis dan membaca entri bertema |
| 4. Melihat kembali | Kalender, rekap, setahun lalu, arsip + pencarian | Semua halaman MVP lengkap |
| 5. Pengaturan & poles | Pengaturan, tema malam/sistem, ekspor (S), PWA, aksesibilitas | Lighthouse ≥ 90 |
| 6. Rilis | Deploy Vercel + Supabase produksi, README, tag v1.0.0 | Demo live dan repo siap ditautkan di CV |
| 7. Mode demo | Login tamu, data contoh, spanduk, pembersihan otomatis | HRD bisa mencoba tanpa akun |
