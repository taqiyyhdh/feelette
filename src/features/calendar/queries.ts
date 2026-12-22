import "server-only";
import { z } from "zod";
import { requireUnlockedUser } from "@/lib/session";
import { firstDayOf } from "./month";
import { toMoodCounts } from "./recap";

// VIEW-1: mood entri terakhir per hari dalam satu bulan (RLS: hanya milik pemanggil)
export async function getCalendar(month: string) {
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase.rpc("calendar_month", { month: firstDayOf(month) });
  if (error) throw new Error("gagal memuat kalender");
  return data;
}

export type CalendarDay = Awaited<ReturnType<typeof getCalendar>>[number];

const topTagsSchema = z.array(z.object({ name: z.string(), count: z.number().int() }));

// VIEW-2, VIEW-3: angka rekap bulanan; grup dan streak dihitung dari sini
export async function getMonthlyRecap(month: string) {
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase
    .rpc("monthly_recap", { month: firstDayOf(month) })
    .single();
  if (error) throw new Error("gagal memuat rekap");

  const topTags = topTagsSchema.safeParse(data.top_tags);
  return {
    total: data.total,
    moodCounts: toMoodCounts(data.mood_counts),
    topTags: topTags.success ? topTags.data : [],
    dateKeys: data.date_keys,
  };
}

export type MonthlyRecap = Awaited<ReturnType<typeof getMonthlyRecap>>;
