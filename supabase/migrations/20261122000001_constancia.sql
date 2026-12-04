-- =============================================================================
-- Ordinis · Constância (sequências de dias)
-- streaks, versões de frequência, registros diários e conquistas.
--  * A sequência NÃO é guardada como contador: é recalculada do histórico, então
--    registros retroativos e mudanças de frequência nunca deixam o passado inconsistente.
--  * Cada mudança de frequência vira uma nova "versão" com data de vigência.
-- =============================================================================

create table public.streaks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  emoji       text not null default '🔥' check (char_length(emoji) between 1 and 16),
  color       text not null default 'orange' check (color in ('blue', 'teal', 'green', 'violet', 'amber', 'rose', 'slate', 'orange')),
  start_date  date not null,
  goal_days   integer check (goal_days is null or goal_days between 1 and 3650),
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);
create index streaks_user_idx on public.streaks (user_id);

create table public.streak_schedules (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  streak_id      uuid not null,
  effective_from date not null,
  frequency      text not null check (frequency in ('daily', 'weekdays')),
  weekdays       smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  created_at     timestamptz not null default now(),
  unique (streak_id, effective_from),
  foreign key (streak_id, user_id) references public.streaks (id, user_id) on delete cascade,
  constraint streak_schedules_weekdays_required check (frequency <> 'weekdays' or cardinality(weekdays) > 0)
);

create table public.streak_checkins (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  streak_id  uuid not null,
  check_date date not null,
  created_at timestamptz not null default now(),
  unique (streak_id, check_date),
  foreign key (streak_id, user_id) references public.streaks (id, user_id) on delete cascade
);
create index streak_checkins_user_date_idx on public.streak_checkins (user_id, check_date);

create table public.streak_achievements (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  streak_id   uuid not null,
  milestone   integer not null check (milestone in (7, 15, 30, 50, 100, 365)),
  achieved_on date not null,
  created_at  timestamptz not null default now(),
  unique (streak_id, milestone),
  foreign key (streak_id, user_id) references public.streaks (id, user_id) on delete cascade
);

create trigger streaks_set_updated_at before update on public.streaks for each row execute function public.set_updated_at();

-- Validações de integridade do histórico ---------------------------------------
-- Registro: não antes do início e não no futuro (tolerância de 1 dia por causa de fusos).
create or replace function public.streak_checkin_guard()
returns trigger language plpgsql set search_path = '' as $$
declare v_start date;
begin
  select start_date into v_start from public.streaks where id = new.streak_id and user_id = new.user_id;
  if v_start is null then raise exception 'Constância não encontrada.'; end if;
  if new.check_date < v_start then raise exception 'Não é possível registrar antes da data de início.' using errcode = '23514'; end if;
  if new.check_date > current_date + 1 then raise exception 'Não é possível registrar dias futuros.' using errcode = '23514'; end if;
  return new;
end $$;
create trigger streak_checkins_guard before insert on public.streak_checkins for each row execute function public.streak_checkin_guard();

-- Início: não pode ficar depois de um registro já existente.
create or replace function public.streak_start_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.start_date > old.start_date and exists (
    select 1 from public.streak_checkins where streak_id = new.id and check_date < new.start_date
  ) then
    raise exception 'A data de início não pode ser posterior a registros já feitos.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger streaks_start_guard before update of start_date on public.streaks for each row execute function public.streak_start_guard();

-- RLS ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['streaks', 'streak_schedules', 'streak_checkins', 'streak_achievements']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; when undefined_object then null;
    end;
  end loop;
end $$;
