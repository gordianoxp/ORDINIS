-- =============================================================================
-- Ordinis · Etapa 5 · Finanças e Diário
-- Controle financeiro manual (sem integração bancária) e diário pessoal privado.
-- =============================================================================

-- ---------------------------------------------------------------- Finanças
create table public.fin_categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type       text not null check (type in ('income', 'expense')),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  color      text not null default 'blue' check (color in ('blue', 'teal', 'green', 'violet', 'amber', 'rose', 'slate', 'orange')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index fin_categories_name_key on public.fin_categories (user_id, type, lower(btrim(name)));

create table public.fin_recurring (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type        text not null check (type in ('income', 'expense')),
  amount      numeric(14, 2) not null check (amount > 0),
  description text not null default '' check (char_length(description) <= 200),
  category_id uuid,
  frequency   text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  start_date  date not null,
  end_date    date,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.fin_categories (id, user_id) on delete set null (category_id),
  constraint fin_recurring_dates check (end_date is null or end_date >= start_date)
);

create table public.fin_transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type         text not null check (type in ('income', 'expense')),
  amount       numeric(14, 2) not null check (amount > 0),
  tx_date      date not null,
  category_id  uuid,
  description  text not null default '' check (char_length(description) <= 200),
  recurring_id uuid,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.fin_categories (id, user_id) on delete set null (category_id),
  foreign key (recurring_id, user_id) references public.fin_recurring (id, user_id) on delete set null (recurring_id)
);
create index fin_transactions_user_date_idx on public.fin_transactions (user_id, tx_date desc) where deleted_at is null;
-- impede gerar duas vezes o mesmo lançamento recorrente na mesma data
create unique index fin_transactions_recurring_once on public.fin_transactions (recurring_id, tx_date) where recurring_id is not null;

create table public.fin_budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id   uuid not null,
  monthly_limit numeric(14, 2) not null check (monthly_limit > 0),
  created_at    timestamptz not null default now(),
  unique (user_id, category_id),
  foreign key (category_id, user_id) references public.fin_categories (id, user_id) on delete cascade
);

create table public.fin_savings_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  target_amount numeric(14, 2) not null check (target_amount > 0),
  target_date   date,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  unique (id, user_id)
);

create table public.fin_savings_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id    uuid not null,
  amount     numeric(14, 2) not null check (amount <> 0),
  entry_date date not null,
  note       text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.fin_savings_goals (id, user_id) on delete cascade
);
create index fin_savings_entries_goal_idx on public.fin_savings_entries (goal_id, entry_date);

create trigger fin_recurring_set_updated_at before update on public.fin_recurring for each row execute function public.set_updated_at();
create trigger fin_transactions_set_updated_at before update on public.fin_transactions for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------- Diário
create table public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '' check (char_length(title) <= 200),
  body       text not null default '' check (char_length(body) <= 100000),
  entry_date date not null,
  tags       text[] not null default '{}' check (cardinality(tags) <= 20),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index journal_entries_user_date_idx on public.journal_entries (user_id, entry_date desc) where deleted_at is null;

create table public.journal_images (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_id   uuid not null,
  path       text not null check (path like (user_id::text || '/%')),
  name       text not null default '' check (char_length(name) <= 255),
  created_at timestamptz not null default now(),
  foreign key (entry_id, user_id) references public.journal_entries (id, user_id) on delete cascade
);
create index journal_images_entry_idx on public.journal_images (entry_id);

create trigger journal_entries_set_updated_at before update on public.journal_entries for each row execute function public.set_updated_at();

-- --------------------------------------------------------- RLS e tempo real
do $$
declare t text;
begin
  foreach t in array array['fin_categories', 'fin_recurring', 'fin_transactions', 'fin_budgets', 'fin_savings_goals', 'fin_savings_entries', 'journal_entries', 'journal_images']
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

-- Storage privado para imagens do diário (pasta por usuário)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journal-images', 'journal-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "journal_images_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'journal-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal_images_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'journal-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal_images_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'journal-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'journal-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal_images_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'journal-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
