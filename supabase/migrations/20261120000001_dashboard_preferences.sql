-- =============================================================================
-- Ordinis · Etapa 2 · Preferências de interface
-- Guarda no perfil o estado do menu lateral e a disposição dos widgets do
-- dashboard, para acompanharem o usuário entre dispositivos.
-- As políticas RLS existentes de public.profiles já cobrem as novas colunas.
-- =============================================================================
alter table public.profiles
  add column if not exists sidebar_collapsed boolean not null default false,
  add column if not exists dashboard_layout jsonb not null default '{}'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_dashboard_layout_valid;

alter table public.profiles
  add constraint profiles_dashboard_layout_valid check (
    jsonb_typeof(dashboard_layout) = 'object'
    and octet_length(dashboard_layout::text) <= 4096
  );
