// prompt refleksi harian (ENT-2): huruf kecil, hangat, tanpa menghakimi
export const PROMPTS = [
  "apa satu hal kecil yang bikin kamu senyum hari ini?",
  "apa yang paling kamu syukuri hari ini?",
  "bagian mana dari hari ini yang ingin kamu ingat?",
  "apa yang bikin kamu capek hari ini, dan apa yang membantu?",
  "siapa yang muncul di pikiranmu hari ini?",
  "apa satu hal yang berjalan lebih baik dari dugaanmu?",
  "kalau hari ini punya warna, warnanya apa?",
  "apa yang sedang kamu tunggu-tunggu?",
  "apa yang kamu pelajari hari ini, sekecil apa pun?",
  "momen apa yang terasa paling tenang hari ini?",
  "apa yang ingin kamu katakan pada dirimu tadi pagi?",
  "apa yang sedang mengganjal di hatimu?",
  "hal baik apa yang kamu lakukan untuk orang lain?",
  "hal baik apa yang dilakukan orang lain untukmu?",
  "makanan atau minuman apa yang paling berkesan hari ini?",
  "lagu apa yang cocok jadi latar hari ini?",
  "apa yang membuatmu tertawa belakangan ini?",
  "apa yang ingin kamu lepaskan sebelum tidur nanti?",
  "di mana kamu merasa paling nyaman hari ini?",
  "apa satu hal yang ingin kamu coba minggu ini?",
  "apa yang membuatmu bangga pada dirimu hari ini?",
  "perasaan apa yang paling sering muncul hari ini?",
  "apa yang kamu butuhkan sekarang?",
  "kalau bisa mengulang satu momen hari ini, momen yang mana?",
  "apa yang kamu lihat di jalan hari ini?",
  "obrolan apa yang masih teringat sampai sekarang?",
  "apa yang ingin kamu lakukan lebih pelan besok?",
  "apa yang sedang kamu khawatirkan, dan seberapa besar sebenarnya?",
  "apa yang bikin hari ini berbeda dari kemarin?",
  "apa kabar badanmu hari ini?",
  "hal sederhana apa yang terasa mewah hari ini?",
  "apa yang ingin kamu ceritakan ke sahabatmu?",
  "apa yang membuatmu merasa dihargai?",
  "apa yang ingin kamu maafkan, dari dirimu atau orang lain?",
  "kalimat apa yang ingin kamu dengar hari ini?",
  "apa yang sedang kamu baca, tonton, atau dengarkan?",
  "kapan terakhir kali kamu merasa benar-benar istirahat?",
  "apa yang kamu harapkan dari esok hari?",
  "apa satu hal yang selesai hari ini?",
  "apa yang membuatmu penasaran belakangan ini?",
  "bagaimana cuaca hari ini memengaruhi suasana hatimu?",
  "siapa yang ingin kamu ucapkan terima kasih?",
  "apa yang membuat rumah terasa seperti rumah?",
  "apa kebiasaan kecil yang ingin kamu jaga?",
  "apa yang ternyata tidak seberat yang kamu kira?",
  "apa yang ingin kamu ingat dari minggu ini?",
  "apa yang membuatmu merasa hidup hari ini?",
  "kalau hari ini sebuah judul buku, judulnya apa?",
  "apa yang sedang tumbuh dalam dirimu?",
  "apa yang ingin kamu katakan pada dirimu setahun lalu?",
  "apa yang bikin kamu merasa cukup hari ini?",
  "batas apa yang kamu jaga hari ini?",
  "hal kecil apa yang kamu perhatikan dan biasanya terlewat?",
  "apa yang membuatmu merasa ditemani?",
  "apa yang kamu rindukan?",
  "apa satu hal yang bisa kamu lepaskan dari daftar hari ini?",
  "apa aroma atau suara yang paling kamu ingat hari ini?",
  "apa yang ingin kamu rayakan, sekecil apa pun?",
  "apa yang kamu pelajari tentang dirimu belakangan ini?",
  "bagaimana kamu ingin menutup hari ini?",
] as const;

const DAY_MS = 86_400_000;

// sama untuk semua orang di tanggal yang sama, berganti tiap hari (date_key yyyy-MM-dd, WIB)
export function promptForDate(dateKey: string): string {
  const day = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS);
  return PROMPTS[((day % PROMPTS.length) + PROMPTS.length) % PROMPTS.length];
}

// tombol ↻: acak, tapi tidak pernah sama dengan prompt yang sedang tampil
export function randomPrompt(current: string, random: () => number = Math.random): string {
  const others = PROMPTS.filter((prompt) => prompt !== current);
  return others[Math.floor(random() * others.length)];
}
