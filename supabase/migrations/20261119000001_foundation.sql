-- =============================================================================
-- Ordinis · Etapa 1 · Fundação
-- Cria: função utilitária updated_at, tabela profiles, trigger de cadastro,
--       políticas RLS e o bucket privado de avatares (com políticas).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Utilitário: mantém updated_at sempre atualizado
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles: 1 linha por usuário (1:1 com auth.users)
-- O e-mail NÃO é duplicado aqui: a fonte da verdade é auth.users.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text        not null default '' check (char_length(full_name) <= 120),
  avatar_path    text,
  theme          text        not null default 'system' check (theme in ('system', 'light', 'dark')),
  timezone       text        not null default 'America/Sao_Paulo' check (char_length(timezone) between 1 and 64),
  locale         text        not null default 'pt-BR' check (locale in ('pt-BR')),
  week_starts_on smallint    not null default 0 check (week_starts_on in (0, 1)),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- o avatar só pode apontar para a pasta do próprio usuário
  constraint profiles_avatar_path_owner check (
    avatar_path is null or avatar_path like (id::text || '/%')
  )
);

comment on table public.profiles is 'Perfil e preferências básicas do usuário (1:1 com auth.users).';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Criação automática do perfil no cadastro
-- Lê nome e fuso horário enviados em options.data do signUp (com validação).
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120);
  v_tz   text := new.raw_user_meta_data ->> 'timezone';
begin
  if v_tz is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = v_tz) then
    v_tz := 'America/Sao_Paulo';
  end if;

  insert into public.profiles (id, full_name, timezone)
  values (new.id, v_name, v_tz);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Row Level Security: cada usuário acessa somente o próprio perfil
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Sem política de DELETE: o perfil só é removido junto com a conta
-- (Edge Function delete-account → cascade a partir de auth.users).

-- -----------------------------------------------------------------------------
-- Storage: bucket PRIVADO de avatares (caminho: <user_id>/<arquivo>)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars_select_own"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_insert_own"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_update_own"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_delete_own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
