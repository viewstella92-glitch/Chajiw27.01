-- Ahayo: AI credits and usage log.
--
-- Every AI call is first "reserved" (credits are counted against the device's
-- daily limit and the whole app's daily limit), then "settled" with the real
-- token numbers. A call that failed before using any tokens gets its credits back.
--
-- The tables have row level security with no policies: the public key cannot
-- read or change them directly. The app only uses the functions below.
-- Read usage yourself in the Supabase dashboard (Table Editor / SQL Editor).
--
-- Days are counted in Thailand time (Asia/Bangkok).

create table if not exists public.ai_usage_daily (
  device_id text not null,
  day date not null,
  credits numeric not null default 0,
  calls int not null default 0,
  primary key (device_id, day)
);

create table if not exists public.ai_usage_global (
  day date primary key,
  credits numeric not null default 0,
  calls int not null default 0,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  cache_hits int not null default 0
);

create table if not exists public.ai_usage_log (
  id uuid primary key default gen_random_uuid(),   -- also the reservation token
  created_at timestamptz not null default now(),
  device_id text not null,
  kind text not null,                               -- segment | breakdown | practice | mnemonic
  credits numeric not null,
  status text not null default 'reserved',          -- reserved | ok | error
  refunded boolean not null default false,
  model text,
  tokens_in int,
  tokens_out int,
  ms int
);
create index if not exists ai_usage_log_created_idx on public.ai_usage_log (created_at desc);

alter table public.ai_usage_daily enable row level security;
alter table public.ai_usage_global enable row level security;
alter table public.ai_usage_log enable row level security;

-- Reserve credits for one AI call. NULL limits mean "count only, never block".
create or replace function public.ai_reserve(
  p_device text, p_kind text, p_cost numeric, p_daily_limit numeric, p_global_limit numeric
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Asia/Bangkok')::date;
  dev_used numeric;
  glob_used numeric;
  ticket uuid;
begin
  if p_device is null or char_length(p_device) not between 8 and 80
     or p_kind not in ('segment','breakdown','practice','mnemonic')
     or p_cost is null or p_cost <= 0 or p_cost > 5 then
    return jsonb_build_object('allowed', false, 'reason', 'bad_request');
  end if;

  insert into ai_usage_global(day) values (d) on conflict do nothing;
  insert into ai_usage_daily(device_id, day) values (p_device, d) on conflict do nothing;
  select credits into glob_used from ai_usage_global where day = d for update;
  select credits into dev_used from ai_usage_daily where device_id = p_device and day = d for update;

  if p_global_limit is not null and glob_used + p_cost > p_global_limit then
    return jsonb_build_object('allowed', false, 'reason', 'global', 'used', dev_used);
  end if;
  if p_daily_limit is not null and dev_used + p_cost > p_daily_limit then
    return jsonb_build_object('allowed', false, 'reason', 'daily', 'used', dev_used);
  end if;

  update ai_usage_global set credits = credits + p_cost, calls = calls + 1 where day = d;
  update ai_usage_daily set credits = credits + p_cost, calls = calls + 1 where device_id = p_device and day = d;
  insert into ai_usage_log(device_id, kind, credits) values (p_device, p_kind, p_cost) returning id into ticket;

  return jsonb_build_object('allowed', true, 'ticket', ticket, 'used', dev_used + p_cost);
end $$;

-- Finish a reservation with the real numbers. Works once per ticket.
-- p_refund gives the credits back (use only when no tokens were spent).
create or replace function public.ai_settle(
  p_ticket uuid, p_ok boolean, p_model text, p_in int, p_out int, p_ms int, p_refund boolean
) returns void
language plpgsql security definer set search_path = public as $$
declare
  rec ai_usage_log%rowtype;
  d date;
begin
  select * into rec from ai_usage_log where id = p_ticket and status = 'reserved' for update;
  if not found then return; end if;
  d := (rec.created_at at time zone 'Asia/Bangkok')::date;

  update ai_usage_log set
    status = case when p_ok then 'ok' else 'error' end,
    model = left(p_model, 60),
    tokens_in = least(greatest(coalesce(p_in, 0), 0), 200000),
    tokens_out = least(greatest(coalesce(p_out, 0), 0), 200000),
    ms = least(greatest(coalesce(p_ms, 0), 0), 600000),
    refunded = coalesce(p_refund, false) and not p_ok
  where id = p_ticket;

  update ai_usage_global set
    tokens_in = tokens_in + least(greatest(coalesce(p_in, 0), 0), 200000),
    tokens_out = tokens_out + least(greatest(coalesce(p_out, 0), 0), 200000)
  where day = d;

  if coalesce(p_refund, false) and not p_ok then
    update ai_usage_global set credits = greatest(credits - rec.credits, 0), calls = greatest(calls - 1, 0) where day = d;
    update ai_usage_daily set credits = greatest(credits - rec.credits, 0), calls = greatest(calls - 1, 0)
      where device_id = rec.device_id and day = d;
  end if;
end $$;

-- Count a request that was answered from the shared cache (no AI, no credits).
create or replace function public.ai_cache_hit() returns void
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Bangkok')::date;
begin
  insert into ai_usage_global(day, cache_hits) values (d, 1)
  on conflict (day) do update set cache_hits = ai_usage_global.cache_hits + 1;
end $$;

revoke all on function public.ai_reserve(text, text, numeric, numeric, numeric) from public;
revoke all on function public.ai_settle(uuid, boolean, text, int, int, int, boolean) from public;
revoke all on function public.ai_cache_hit() from public;
grant execute on function public.ai_reserve(text, text, numeric, numeric, numeric) to anon, authenticated;
grant execute on function public.ai_settle(uuid, boolean, text, int, int, int, boolean) to anon, authenticated;
grant execute on function public.ai_cache_hit() to anon, authenticated;
