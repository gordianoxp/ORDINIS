-- =============================================================================
-- Ordinis · Etapa 3 · Organização e rotina
-- Tarefas (categorias, etiquetas), calendário (eventos) e hábitos (registros).
--
-- Segurança:
--  * RLS em todas as tabelas: cada usuário acessa somente o que é seu.
--  * Chaves estrangeiras COMPOSTAS (id, user_id): impedem apontar para um registro
--    de outro usuário (ex.: usar a categoria de outra pessoa numa tarefa).
--  * "Excluir" tarefas, eventos e hábitos grava deleted_at (permite desfazer).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Categorias e etiquetas
-- -----------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scope      text not null default 'task' check (scope in ('task')),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  color      text not null default 'blue' check (color in ('blue', 'teal', 'green', 'violet', 'amber', 'rose', 'slate')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index categories_user_scope_name_key on public.categories (user_id, scope, lower(btrim(name)));

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index tags_user_name_key on public.tags (user_id, lower(btrim(name)));

-- -----------------------------------------------------------------------------
-- Tarefas
-- -----------------------------------------------------------------------------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 5000),
  status      text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  priority    text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date    date,
  due_time    time,
  category_id uuid,
  recurrence  jsonb check (recurrence is null or (jsonb_typeof(recurrence) = 'object' and octet_length(recurrence::text) <= 1024)),
  reminder_offset_minutes integer check (reminder_offset_minutes is null or reminder_offset_minutes between 0 and 20160),
  completed_at timestamptz,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id),
  constraint tasks_due_time_needs_date check (due_time is null or due_date is not null),
  constraint tasks_reminder_needs_time check (reminder_offset_minutes is null or due_time is not null),
  constraint tasks_recurrence_needs_date check (recurrence is null or due_date is not null)
);
create index tasks_user_active_idx on public.tasks (user_id, status, due_date) where deleted_at is null;

create table public.task_tags (
  task_id    uuid not null,
  tag_id     uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (task_id, tag_id),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- Eventos do calendário (instantes em UTC; a interface converte para o seu fuso)
-- -----------------------------------------------------------------------------
create table public.events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 5000),
  location    text not null default '' check (char_length(location) <= 200),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  all_day     boolean not null default false,
  recurrence  jsonb check (recurrence is null or (jsonb_typeof(recurrence) = 'object' and octet_length(recurrence::text) <= 1024)),
  reminder_offset_minutes integer check (reminder_offset_minutes is null or reminder_offset_minutes between 0 and 20160),
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint events_end_after_start check (ends_at >= starts_at)
);
create index events_user_active_idx on public.events (user_id, starts_at) where deleted_at is null;

-- -----------------------------------------------------------------------------
-- Hábitos e registros
-- -----------------------------------------------------------------------------
create table public.habits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  description   text not null default '' check (char_length(description) <= 1000),
  -- daily: todos os dias | weekdays: dias específicos | weekly: N dias por semana, em qualquer dia
  frequency     text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekly')),
  weekdays      smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  weekly_target smallint check (weekly_target is null or weekly_target between 1 and 7),
  -- meta por dia: quantas vezes (ou unidades) contam como "concluído" (ex.: 8 copos)
  daily_target  integer not null default 1 check (daily_target between 1 and 1000),
  unit          text not null default '' check (char_length(unit) <= 20),
  time_of_day   time,
  start_date    date not null default current_date,
  archived_at   timestamptz,
  deleted_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id),
  constraint habits_weekdays_required check (frequency <> 'weekdays' or cardinality(weekdays) > 0),
  constraint habits_weekly_target_required check (frequency <> 'weekly' or weekly_target is not null)
);
create index habits_user_active_idx on public.habits (user_id) where deleted_at is null;

create table public.habit_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id   uuid not null,
  log_date   date not null,
  value      integer not null default 1 check (value between 0 and 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, log_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, log_date);

-- -----------------------------------------------------------------------------
-- updated_at automático
-- -----------------------------------------------------------------------------
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at       before update on public.tasks       for each row execute function public.set_updated_at();
create trigger events_set_updated_at      before update on public.events      for each row execute function public.set_updated_at();
create trigger habits_set_updated_at      before update on public.habits      for each row execute function public.set_updated_at();
create trigger habit_logs_set_updated_at  before update on public.habit_logs  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- RLS: cada usuário acessa somente os próprios registros
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['categories', 'tags', 'tasks', 'task_tags', 'events', 'habits', 'habit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Sincronização em tempo real entre dispositivos (Supabase Realtime)
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['categories', 'tags', 'tasks', 'task_tags', 'events', 'habits', 'habit_logs']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception
      when duplicate_object then null;
      when undefined_object then null;
    end;
  end loop;
end $$;
