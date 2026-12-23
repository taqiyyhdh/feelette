# Referensi desain — feelette

Folder ini berisi mockup final setiap layar dalam dua bentuk:

| Bentuk | Kegunaan |
| --- | --- |
| `*.png` | Melihat tampilan keseluruhan: tata letak, suasana, hierarki |
| `*.html` | Membaca nilai persis: ukuran, jarak, radius, font, warna, teks. Bisa dibuka di browser, dan tautan antar layar bisa diklik |

Ada dua subfolder: `terang/` (tema terang) dan `malam/` (tema malam). Ukuran layar 390×844, kecuali beberapa layar yang lebih panjang karena isinya bisa di-scroll.

## Cara memakai (untuk manusia dan agent)

1. Cari layar yang sedang dikerjakan di tabel bawah. Lihat juga kolom **Langkah** yang mencocokkan layar dengan langkah di `docs/ROADMAP.md`.
2. Buka **PNG** terang dan malam untuk memahami tampilannya.
3. Buka **HTML** untuk mengambil nilai persis.
4. **Jangan menyalin HTML mentah ke kode produksi.** HTML ini memakai style inline dan warna hex. Di aplikasi:
   - warna hex → token dari `docs/SYSTEM_DESIGN.md` §6 (mis. `#FFF6F9` → `bg-card` di terang, `#2C2F55` → `bg-card` di malam)
   - susun ulang sebagai komponen (`components/ui`, `features/*/components`)
   - semantik tetap: `<button>`, `<a>`, `<label>`, `aria-label`
5. Teks seperti judul entri, angka rekap, dan tanggal adalah **contoh data**. Ambil dari database, jangan di-hardcode.

## Daftar layar

| Layar | Route / komponen | Terang | Malam | PRD | Langkah |
| --- | --- | --- | --- | --- | --- |
| Masuk | `/masuk` | [png](terang/masuk.png) · [html](terang/masuk.html) | [png](malam/masuk.png) · [html](malam/masuk.html) | AUTH-1, AUTH-2 | 1.1 |
| Buat PIN | `/pin/buat` | [png](terang/pin-buat.png) · [html](terang/pin-buat.html) | [png](malam/pin-buat.png) · [html](malam/pin-buat.html) | AUTH-3 | 2.2, 2.3 |
| Kunci PIN | `/kunci` | [png](terang/kunci.png) · [html](terang/kunci.html) | [png](malam/kunci.png) · [html](malam/kunci.html) | AUTH-4, AUTH-5 | 2.4, 2.5 |
| Ganti PIN | `/pengaturan/ganti-pin` | [png](terang/ganti-pin.png) · [html](terang/ganti-pin.html) | [png](malam/ganti-pin.png) · [html](malam/ganti-pin.html) | AUTH-7 | 2.7 |
| Tulis hari ini | `/` | [png](terang/tulis.png) · [html](terang/tulis.html) | [png](malam/tulis.png) · [html](malam/tulis.html) | ENT-1, ENT-2, MOOD-1 | 3.2 |
| Panel mood & tag | komponen `MoodSheet` | [png](terang/panel-mood.png) · [html](terang/panel-mood.html) | [png](malam/panel-mood.png) · [html](malam/panel-mood.html) | MOOD-5 | 3.5 |
| Editor menulis | `/entri/[id]/edit` | [png](terang/editor.png) · [html](terang/editor.html) | [png](malam/editor.png) · [html](malam/editor.html) | ENT-5 – ENT-8 | 3.3, 3.4 |
| Baca entri (senang) | `/entri/[id]` | [png](terang/baca-entri-senang.png) · [html](terang/baca-entri-senang.html) | [png](malam/baca-entri-senang.png) · [html](malam/baca-entri-senang.html) | MOOD-3, VIEW-6 | 3.6 |
| Baca entri (sedih) | `/entri/[id]` | [png](terang/baca-entri-sedih.png) · [html](terang/baca-entri-sedih.html) | [png](malam/baca-entri-sedih.png) · [html](malam/baca-entri-sedih.html) | MOOD-3, VIEW-6 | 3.6 |
| Dialog hapus | komponen `DeleteDialog` | [png](terang/dialog-hapus.png) · [html](terang/dialog-hapus.html) | [png](malam/dialog-hapus.png) · [html](malam/dialog-hapus.html) | ENT-9 | 3.7 |
| Kalender mood | `/kalender` | [png](terang/kalender.png) · [html](terang/kalender.html) | [png](malam/kalender.png) · [html](malam/kalender.html) | VIEW-1, VIEW-2 | 4.2 |
| Rekap bulanan | `/rekap` | [png](terang/rekap.png) · [html](terang/rekap.html) | [png](malam/rekap.png) · [html](malam/rekap.html) | VIEW-3 | 4.3 |
| Hari ini, setahun lalu | `/setahun-lalu` | [png](terang/setahun-lalu.png) · [html](terang/setahun-lalu.html) | [png](malam/setahun-lalu.png) · [html](malam/setahun-lalu.html) | VIEW-4 | 4.4 |
| Arsip | `/arsip` | [png](terang/arsip.png) · [html](terang/arsip.html) | [png](malam/arsip.png) · [html](malam/arsip.html) | VIEW-5 | 4.5 |
| Pengaturan | `/pengaturan` | [png](terang/pengaturan.png) · [html](terang/pengaturan.html) | [png](malam/pengaturan.png) · [html](malam/pengaturan.html) | SET-1 – SET-5 | 5.1 |
| Panduan tema | token & motif | [png](terang/panduan-tema.png) · [html](terang/panduan-tema.html) | — | MOOD-2 | 0.3, 0.4 |

## Hal yang tidak ada di mockup

Ikuti gaya layar terdekat untuk bagian berikut:

- **Status muat (`loading.tsx`)**: kerangka kartu dengan warna `--card` dan garis jahitan, tanpa spinner berputar.
- **Tampilan kosong** (belum ada entri, pencarian tidak ditemukan): satu motif besar (awan) + kalimat hangat huruf kecil, mis. "belum ada cerita di sini. mau mulai menulis?".
- **Error & 404**: kartu bertema dengan motif bulan sabit dan tombol "coba lagi" / "kembali".
- **Tema mood selain senang dan sedih di layar baca entri**: ganti token `--m-*` sesuai SYSTEM_DESIGN §6. Polanya sama persis.
- **Tombol "coba demo"** (fase 7): tombol sekunder berbingkai di bawah tombol Google.

## Catatan perbedaan yang disengaja

- Di mockup, "sidik jari" bertanda *segera hadir*. Fitur ini memang di luar MVP; tampilkan sebagai toggle nonaktif.
- Tautan "sebelumnya / berikutnya" di layar baca entri masih `#` di mockup. Di aplikasi, tautan ini mengarah ke entri yang sebenarnya.
- **Fitur foto ditunda ke setelah v1 (PRD §4.2), jadi bagian foto di mockup jangan dibuat:** kotak "foto hari ini" di editor dan baca entri, tombol "tambah foto" di toolbar editor, dan chip filter "ada foto" di arsip. Bagian itu dihapus saja dan elemen di bawahnya langsung naik.
- **Tombol "stiker bintang" di toolbar editor tidak dibuat**: tidak ada di PRD (ENT-5 hanya tebal, miring, daftar, dan "Aa"). Keputusan pemilik, 2026-12-22.
- **Memilih mood di beranda langsung membuat entri** lalu membuka editor (`/entri/[id]/edit`); di mockup, chip mood mengarah ke panel mood. Panel mood & tag (langkah 3.5) disisipkan di antara keduanya. Entri yang ditinggal tanpa tulisan tetap tersimpan sebagai catatan mood.
- **Pengaturan: toggle "tema malam" diganti baris pilihan "tema"** (terang / malam / ikuti sistem), bergaya sama dengan "ukuran huruf". PRD MOOD-4 dan SET-1 meminta tiga pilihan. Keputusan pemilik, 2026-12-22.
- **Pengaturan: baris "kunci dengan PIN" tidak dibuat.** PIN selalu wajib (AUTH-4), jadi tidak ada toggle untuk mematikannya. Keputusan pemilik, 2026-12-22.
- **Pengaturan: keterangan "pengingat menulis" menjadi "jam menulis harian · notifikasi menyusul"**, karena jam pengingat baru disimpan (SET-3) dan notifikasi belum ada. Nilai "mati" tampil bila jam belum dipilih.
- **Pengaturan: "ekspor diary" hanya JSON** (SET-4, langkah 5.3); PDF tidak ada di PRD.
- **Kontras (langkah 5.5): beberapa warna digeser sedikit dari mockup supaya teks ≥ 4,5:1.** `--accent` terang `#B8336A` → `#AD2F63`, aksen (`--m-deep`) senang → `#AD2F63` dan bahagia `#A8285C` → `#A02656`, `--danger` malam `#E8796B` → `#EA8072`, titik berat `#5E7AA8` → `#56719C`. Teks kotak penyemangat bahagia di tema malam memakai `--m-note-text` `#F592B4` (garis tepi dan motif tetap `#EF6F9A`). Teks di atas titik mood (lencana mood, rekap) memakai `--m-on-dot`, jadi putih di atas titik berat. Keputusan pemilik, 2026-12-23.
- **Kalender tetap membedakan mood lewat warna** seperti mockup, dengan legenda dan `aria-label` per tanggal ("13 november, berat"). Keputusan pemilik, 2026-12-23.
