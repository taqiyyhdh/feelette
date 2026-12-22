import { todayWIB } from "@/lib/date";

// bulan kalender ditulis "yyyy-MM" (query string ?bulan=), selalu bulan dalam WIB
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const MONTH_NAMES = [
  "januari",
  "februari",
  "maret",
  "april",
  "mei",
  "juni",
  "juli",
  "agustus",
  "september",
  "oktober",
  "november",
  "desember",
] as const;

export function currentMonthWIB(now: Date = new Date()): string {
  return todayWIB(now).slice(0, 7);
}

// ?bulan= yang tidak sah, kosong, atau di masa depan jatuh ke bulan berjalan
export function parseMonthParam(value: unknown, current: string): string {
  if (typeof value !== "string" || !MONTH_PATTERN.test(value)) return current;
  return value > current ? current : value;
}

function splitMonth(month: string): [year: number, month: number] {
  const [year, monthNumber] = month.split("-").map(Number);
  return [year, monthNumber];
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = splitMonth(month);
  const index = year * 12 + (monthNumber - 1) + delta;
  const shiftedYear = Math.floor(index / 12);
  return `${shiftedYear}-${String((index % 12) + 1).padStart(2, "0")}`;
}

// tanggal pertama bulan, untuk parameter fungsi SQL
export function firstDayOf(month: string): string {
  return `${month}-01`;
}

// "desember 2026"
export function formatMonthTitle(month: string): string {
  const [year, monthNumber] = splitMonth(month);
  return `${MONTH_NAMES[monthNumber - 1]} ${year}`;
}

export function monthName(month: string): string {
  return MONTH_NAMES[splitMonth(month)[1] - 1];
}

// sel kalender: null = kotak kosong sebelum tanggal 1 (minggu dimulai Senin)
export function monthGrid(month: string): (string | null)[] {
  const [year, monthNumber] = splitMonth(month);
  // hanya hitungan kalender, jadi UTC aman dipakai (tidak ada jam yang bergeser)
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const leading = (firstWeekday + 6) % 7;
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
}

export const WEEKDAYS = ["sen", "sel", "rab", "kam", "jum", "sab", "min"] as const;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// VIEW-4: tanggal yang sama (yyyy-MM-dd) di tahun fromYear s.d. tahun lalu, terbaru dulu.
// 29 feb hanya ada di tahun kabisat; tanggal tidak sah membuat query Postgres galat
export function sameDayInPastYears(today: string, fromYear: number): string[] {
  const year = Number(today.slice(0, 4));
  const monthDay = today.slice(4);
  const keys: string[] = [];
  for (let y = year - 1; y >= fromYear; y--) {
    if (monthDay === "-02-29" && !isLeapYear(y)) continue;
    keys.push(`${y}${monthDay}`);
  }
  return keys;
}

// "16 desember" untuk subjudul kenangan
export function formatDayMonth(dateKey: string): string {
  return `${Number(dateKey.slice(8))} ${monthName(dateKey.slice(0, 7))}`;
}
