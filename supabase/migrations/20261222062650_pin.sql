-- PIN: tabel user_pins dan fungsi pengelolanya (SYSTEM_DESIGN §2.2–2.4, §4.2).
-- Aplikasi tidak pernah membaca tabel ini; semua akses lewat fungsi security definer
-- yang hanya bekerja pada baris milik auth.uid() (AGENTS aturan 6).

create extension if not exists pgcrypto with schema extensions;

-- ---------- tabel ----------

create table public.user_pins (
  user_id      uuid primary key references auth.users on delete cascade,
  pin_hash     text        not null,               -- bcrypt, tidak pernah teks asli
  failed_count smallint    not null default 0,
  locked_until timestamptz,
  updated_at   timestamptz not null default now()
);

create trigger user_pins_set_updated_at
  before update on public.user_pins
  for each row execute function public.set_updated_at();

-- RLS aktif tanpa policy, dan hak tabel dicabut: klien ditolak sama sekali
-- (bukan sekadar hasil kosong), jadi hash PIN tidak mungkin terbaca
alter table public.user_pins enable row level security;
revoke all on table public.user_pins from anon, authenticated;

-- ---------- fungsi ----------
-- Aturan PIN (SYSTEM_DESIGN §5) juga dicek di sini, bukan hanya di Zod,
-- supaya PIN lemah tidak bisa disimpan lewat RPC langsung.

create function public.set_pin(pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'harus masuk dulu' using errcode = '42501';
  end if;
  if pin is null or pin !~ '^[0-9]{4}$' or pin = '1234' or pin ~ '^(.)\1{3}$' then
    raise exception 'pin tidak valid' using errcode = '22023';
  end if;

  -- hanya membuat: /pin/buat bisa dibuka tanpa PIN, jadi menimpa PIN harus lewat
  -- change_pin (butuh PIN lama) atau reset_pin (alur lupa PIN)
  insert into public.user_pins (user_id, pin_hash)
    values (uid, extensions.crypt(pin, extensions.gen_salt('bf', 10)))
    on conflict (user_id) do nothing;
  if not found then
    raise exception 'pin sudah ada' using errcode = '23505';
  end if;
end;
$$;

-- retry_after: sisa jeda dalam detik (seperti header HTTP Retry-After), null bila tidak dijeda
create function public.verify_pin(pin text)
returns table (ok boolean, retry_after integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  rec public.user_pins;
  fails smallint;
  wait_seconds integer;
  lock_until timestamptz;
begin
  if uid is null then
    raise exception 'harus masuk dulu' using errcode = '42501';
  end if;
  if pin is null or pin !~ '^[0-9]{4}$' then
    raise exception 'pin tidak valid' using errcode = '22023';
  end if;

  -- for update: percobaan paralel diproses bergantian, jadi batas percobaan tidak bisa diakali
  select * into rec from public.user_pins p where p.user_id = uid for update;
  if not found then
    raise exception 'pin belum dibuat' using errcode = 'P0002';
  end if;

  -- selama jeda, PIN tidak diperiksa sama sekali (yang benar pun ditolak) dan tidak dihitung
  if rec.locked_until > now() then
    return query select false, ceil(extract(epoch from rec.locked_until - now()))::integer;
    return;
  end if;

  if extensions.crypt(pin, rec.pin_hash) = rec.pin_hash then
    update public.user_pins p
      set failed_count = 0, locked_until = null
      where p.user_id = uid;
    return query select true, null::integer;
    return;
  end if;

  -- salah ke-5 dan seterusnya: jeda 60 detik × 2^(n-5), maks. 1 hari supaya tidak overflow
  fails := least(rec.failed_count + 1, 100);
  if fails >= 5 then
    wait_seconds := least(60 * power(2, fails - 5), 86400)::integer;
    lock_until := now() + make_interval(secs => wait_seconds);
  end if;
  update public.user_pins p
    set failed_count = fails, locked_until = lock_until
    where p.user_id = uid;
  return query select false, wait_seconds;
end;
$$;

create function public.change_pin(old_pin text, new_pin text)
returns table (ok boolean, retry_after integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new_pin is null or new_pin !~ '^[0-9]{4}$' or new_pin = '1234' or new_pin ~ '^(.)\1{3}$' then
    raise exception 'pin tidak valid' using errcode = '22023';
  end if;

  -- PIN lama dicek lewat verify_pin supaya ikut batas percobaan yang sama
  select v.ok, v.retry_after into ok, retry_after from public.verify_pin(old_pin) v;
  if ok then
    update public.user_pins p
      set pin_hash = extensions.crypt(new_pin, extensions.gen_salt('bf', 10))
      where p.user_id = auth.uid();
  end if;
  return next;
end;
$$;

create function public.has_pin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_pins p where p.user_id = auth.uid());
$$;

-- dipanggil di alur lupa PIN, setelah pengguna masuk ulang dengan Google
create function public.reset_pin()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.user_pins p where p.user_id = auth.uid();
$$;

-- hanya pengguna yang sudah masuk; Postgres memberi execute ke public secara bawaan
-- dan Supabase memberi ke anon
revoke execute on function
  public.set_pin(text),
  public.verify_pin(text),
  public.change_pin(text, text),
  public.has_pin(),
  public.reset_pin()
from public, anon;

grant execute on function
  public.set_pin(text),
  public.verify_pin(text),
  public.change_pin(text, text),
  public.has_pin(),
  public.reset_pin()
to authenticated;
