-- Fungsi baca untuk kalender dan rekap bulanan (SYSTEM_DESIGN §2.4, PRD VIEW-1 – VIEW-3).
-- security invoker: tunduk pada RLS seperti query biasa, jadi hanya data pemanggil yang terbaca.
-- Batas bulan dihitung dengan aritmetika date (bukan date_trunc) supaya tidak bergantung
-- pada zona waktu sesi; date_key sendiri sudah tanggal WIB.

-- satu baris per hari: mood dan id entri terakhir di hari itu
create function public.calendar_month(month date)
returns table (date_key date, mood public.mood, entry_id uuid)
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select month - (extract(day from month)::int - 1) as first_day
  )
  select distinct on (e.date_key) e.date_key, e.mood, e.id
  from public.entries e, bounds b
  where e.date_key >= b.first_day
    and e.date_key < (b.first_day + interval '1 month')::date
  order by e.date_key, e.entry_at desc, e.id desc;
$$;

-- satu baris: jumlah entri, jumlah per mood, 3 tag teratas, dan tanggal unik untuk streak.
-- Grup positif/netral/berat dan streak dihitung di TypeScript (src/features/calendar/recap.ts)
create function public.monthly_recap(month date)
returns table (total int, mood_counts jsonb, top_tags jsonb, date_keys date[])
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select month - (extract(day from month)::int - 1) as first_day
  ),
  month_entries as (
    select e.id, e.mood, e.date_key
    from public.entries e, bounds b
    where e.date_key >= b.first_day
      and e.date_key < (b.first_day + interval '1 month')::date
  ),
  mood_totals as (
    select m.mood::text as mood, count(*)::int as n
    from month_entries m
    group by m.mood
  ),
  tag_totals as (
    select t.name, count(*)::int as n
    from month_entries m
    join public.entry_tags et on et.entry_id = m.id
    join public.tags t on t.id = et.tag_id
    group by t.id, t.name
    order by n desc, t.name
    limit 3
  )
  select
    (select count(*)::int from month_entries),
    coalesce((select jsonb_object_agg(mt.mood, mt.n) from mood_totals mt), '{}'::jsonb),
    coalesce(
      (select jsonb_agg(jsonb_build_object('name', tt.name, 'count', tt.n) order by tt.n desc, tt.name)
       from tag_totals tt),
      '[]'::jsonb
    ),
    coalesce(
      (select array_agg(distinct m.date_key order by m.date_key) from month_entries m),
      '{}'::date[]
    );
$$;

-- hanya pengguna yang sudah masuk; Postgres memberi execute ke public secara bawaan
-- dan Supabase memberi ke anon
revoke execute on function
  public.calendar_month(date),
  public.monthly_recap(date)
from public, anon;

grant execute on function
  public.calendar_month(date),
  public.monthly_recap(date)
to authenticated;
