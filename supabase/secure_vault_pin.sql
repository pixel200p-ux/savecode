create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.vault_pin_config (
  id boolean primary key default true check (id),
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.vault_pin_attempts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  failed_attempts smallint not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz
);

alter table public.vault_pin_config enable row level security;
alter table public.vault_pin_attempts enable row level security;
revoke all on table public.vault_pin_config from public, anon, authenticated;
revoke all on table public.vault_pin_attempts from public, anon, authenticated;

create or replace function public.set_vault_pin(new_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new_pin is null or new_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN must contain exactly six digits' using errcode = '22023';
  end if;

  insert into public.vault_pin_config (id, pin_hash)
  values (true, extensions.crypt(new_pin, extensions.gen_salt('bf', 12)))
  on conflict (id) do update
  set pin_hash = excluded.pin_hash,
      updated_at = pg_catalog.clock_timestamp();
end;
$function$;

revoke all on function public.set_vault_pin(text) from public, anon, authenticated, service_role;

create or replace function public.verify_vault_pin(input_pin text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  caller_id uuid := auth.uid();
  caller_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  current_attempt public.vault_pin_attempts%rowtype;
  stored_hash text;
begin
  if caller_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if caller_email = '' or not exists (
    select 1
    from public.allowed_emails
    where lower(btrim(email)) = caller_email
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if input_pin is null or input_pin !~ '^[0-9]{6}$' then
    return false;
  end if;

  insert into public.vault_pin_attempts (user_id)
  values (caller_id)
  on conflict (user_id) do nothing;

  select *
  into current_attempt
  from public.vault_pin_attempts
  where user_id = caller_id
  for update;

  if current_attempt.locked_until > pg_catalog.clock_timestamp() then
    raise exception 'Too many failed PIN attempts' using errcode = 'P0001';
  end if;

  if current_attempt.window_started_at
      < pg_catalog.clock_timestamp() - interval '15 minutes' then
    update public.vault_pin_attempts
    set failed_attempts = 0,
        window_started_at = pg_catalog.clock_timestamp(),
        locked_until = null
    where user_id = caller_id;
    current_attempt.failed_attempts := 0;
  end if;

  select pin_hash
  into stored_hash
  from public.vault_pin_config
  where id = true;

  if stored_hash is null then
    raise exception 'Vault PIN is not configured' using errcode = '55000';
  end if;

  if extensions.crypt(input_pin, stored_hash) = stored_hash then
    update public.vault_pin_attempts
    set failed_attempts = 0,
        window_started_at = pg_catalog.clock_timestamp(),
        locked_until = null
    where user_id = caller_id;
    return true;
  end if;

  if current_attempt.failed_attempts + 1 >= 5 then
    update public.vault_pin_attempts
    set failed_attempts = 5,
        locked_until = pg_catalog.clock_timestamp() + interval '15 minutes'
    where user_id = caller_id;
  else
    update public.vault_pin_attempts
    set failed_attempts = current_attempt.failed_attempts + 1
    where user_id = caller_id;
  end if;

  return false;
end;
$function$;

revoke all on function public.verify_vault_pin(text) from public, anon;
grant execute on function public.verify_vault_pin(text) to authenticated;
notify pgrst, 'reload schema';

-- In the Supabase SQL Editor, initialize or change the PIN:
-- select public.set_vault_pin('<141114>');
