-- =============================================================================
-- Ordinis · Etapa 4 · Objetivos e Projetos
-- Objetivos (com etapas), projetos (etapas, anotações, arquivos, histórico) e
-- vínculos com tarefas e hábitos. Mesmas garantias das etapas anteriores:
-- RLS por usuário e chaves estrangeiras compostas (id + usuário).
-- =============================================================================

-- Categorias passam a servir também a objetivos e projetos
alter table public.categories drop constraint if exists categories_scope_check;
alter table public.categories add constraint categories_scope_check check (scope in ('task', 'goal', 'project'));

create table public.goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  category_id uuid,
  start_date  date,
  due_date    date,
  -- usado quando o objetivo não tem etapas nem tarefas vinculadas
  progress    smallint not null default 0 check (progress between 0 and 100),
  notes       text not null default '' check (char_length(notes) <= 10000),
  status      text not null default 'active' check (status in ('active', 'done', 'archived')),
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id),
  constraint goals_dates_order check (start_date is null or due_date is null or due_date >= start_date)
);
create index goals_user_idx on public.goals (user_id) where deleted_at is null;

create table public.goal_milestones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id    uuid not null,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  done       boolean not null default false,
  done_at    timestamptz,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index goal_milestones_goal_idx on public.goal_milestones (goal_id, position);

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  cover_path  text,
  status      text not null default 'planning' check (status in ('planning', 'active', 'paused', 'done')),
  category_id uuid,
  start_date  date,
  due_date    date,
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id),
  constraint projects_cover_owner check (cover_path is null or cover_path like (user_id::text || '/%')),
  constraint projects_dates_order check (start_date is null or due_date is null or due_date >= start_date)
);
create index projects_user_idx on public.projects (user_id) where deleted_at is null;

create table public.project_stages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  done       boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index project_stages_project_idx on public.project_stages (project_id, position);

create table public.project_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  title      text not null default '' check (char_length(title) <= 200),
  body       text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);

create table public.project_files (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  path       text not null check (path like (user_id::text || '/%')),
  name       text not null check (char_length(name) between 1 and 255),
  size_bytes bigint not null check (size_bytes >= 0),
  mime_type  text not null default '',
  created_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index project_files_project_idx on public.project_files (project_id);

create table public.project_activity (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  message    text not null check (char_length(message) between 1 and 300),
  created_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index project_activity_project_idx on public.project_activity (project_id, created_at desc);

-- Vínculos de tarefas e hábitos com objetivos/projetos (sem apontar para dados de outra pessoa)
alter table public.tasks add column goal_id uuid, add column project_id uuid;
alter table public.tasks
  add constraint tasks_goal_fk foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id),
  add constraint tasks_project_fk foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id);
create index tasks_goal_idx on public.tasks (goal_id) where goal_id is not null;
create index tasks_project_idx on public.tasks (project_id) where project_id is not null;

alter table public.habits add column goal_id uuid;
alter table public.habits
  add constraint habits_goal_fk foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id);

create trigger goals_set_updated_at before update on public.goals for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger project_notes_set_updated_at before update on public.project_notes for each row execute function public.set_updated_at();

-- RLS + tempo real -----------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['goals', 'goal_milestones', 'projects', 'project_stages', 'project_notes', 'project_files', 'project_activity']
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

-- Storage: bucket privado (capas e anexos), pasta por usuário -----------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

create policy "project_files_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "project_files_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "project_files_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "project_files_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
