-- =============================================================================
-- Ordinis · Vida Espiritual
--
-- Conteúdo PESSOAL (privado, RLS por user_id):
--   sp_settings, sp_prayers, sp_prayer_favorites, sp_prayer_logs, sp_rosary_logs,
--   sp_books, sp_reading_logs, sp_book_notes, sp_exam_entries, sp_rule_items,
--   sp_rule_logs, sp_sacrament_records, sp_journal_entries, sp_notes
--
-- Conteúdo COMPARTILHÁVEL (somente leitura para usuários autenticados):
--   sp_liturgical_feasts  (festas fixas do calendário; a parte móvel — Páscoa,
--                          tempos, domingos — é calculada no app e não é gravada)
--
-- Os textos das orações, os mistérios do Rosário e os roteiros de exame de
-- consciência ficam versionados no código (src/features/spiritual/content),
-- para revisão e correção de fidelidade via controle de versão.
--
-- Privacidade: nenhuma tabela daqui é usada em estatísticas gerais, no Dashboard,
-- na Constância ou em qualquer recurso de IA/compartilhamento. Exame de
-- consciência e registros sacramentais não são publicados no Realtime
-- (sincronizam por consulta ao abrir/voltar à tela).
-- =============================================================================

-- ------------------------------------------------------------- Preferências
create table public.sp_settings (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  rosary_scheme   text not null default 'traditional' check (rosary_scheme in ('traditional', 'with_luminous')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ------------------------------------------------------------------ Orações
-- Somente orações PESSOAIS do usuário. As orações da tradição ficam no código.
create table public.sp_prayers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 160),
  body       text not null check (char_length(btrim(body)) between 1 and 20000),
  category   text not null default 'pessoais' check (char_length(category) between 1 and 40),
  source     text not null default '' check (char_length(source) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index sp_prayers_user_idx on public.sp_prayers (user_id, lower(title));

-- Favoritos e registros apontam para UMA oração: da tradição (system_slug) ou pessoal (prayer_id).
create table public.sp_prayer_favorites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  system_slug text check (system_slug is null or char_length(system_slug) between 1 and 80),
  prayer_id   uuid,
  created_at  timestamptz not null default now(),
  foreign key (prayer_id, user_id) references public.sp_prayers (id, user_id) on delete cascade,
  constraint sp_prayer_favorites_one_target check ((system_slug is null) <> (prayer_id is null))
);
create unique index sp_prayer_favorites_system_key on public.sp_prayer_favorites (user_id, system_slug) where system_slug is not null;
create unique index sp_prayer_favorites_personal_key on public.sp_prayer_favorites (user_id, prayer_id) where prayer_id is not null;

create table public.sp_prayer_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  system_slug text check (system_slug is null or char_length(system_slug) between 1 and 80),
  prayer_id   uuid,
  prayed_on   date not null,
  note        text not null default '' check (char_length(note) <= 1000),
  created_at  timestamptz not null default now(),
  foreign key (prayer_id, user_id) references public.sp_prayers (id, user_id) on delete cascade,
  constraint sp_prayer_logs_one_target check ((system_slug is null) <> (prayer_id is null))
);
create index sp_prayer_logs_user_date_idx on public.sp_prayer_logs (user_id, prayed_on desc);

-- ----------------------------------------------------------------- Rosário
create table public.sp_rosary_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prayed_on   date not null,
  mystery_set text not null check (mystery_set in ('joyful', 'luminous', 'sorrowful', 'glorious')),
  intention   text not null default '' check (char_length(intention) <= 300),
  note        text not null default '' check (char_length(note) <= 4000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index sp_rosary_logs_user_date_idx on public.sp_rosary_logs (user_id, prayed_on desc);

-- ---------------------------------------------------------------- Leituras
create table public.sp_books (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  author        text not null default '' check (char_length(author) <= 160),
  category      text not null default '' check (char_length(category) <= 60),
  status        text not null default 'want' check (status in ('want', 'reading', 'paused', 'done')),
  total_pages   integer check (total_pages is null or total_pages between 1 and 20000),
  current_page  integer not null default 0 check (current_page >= 0),
  goal_date     date,
  goal_per_day  integer check (goal_per_day is null or goal_per_day between 1 and 2000),
  started_on    date,
  finished_on   date,
  notes         text not null default '' check (char_length(notes) <= 4000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id)
);
create index sp_books_user_status_idx on public.sp_books (user_id, status);

create table public.sp_reading_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id    uuid not null,
  logged_on  date not null,
  pages_read integer not null default 0 check (pages_read between 0 and 5000),
  page_to    integer check (page_to is null or page_to >= 0),
  chapter    text not null default '' check (char_length(chapter) <= 120),
  note       text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (book_id, user_id) references public.sp_books (id, user_id) on delete cascade
);
create index sp_reading_logs_book_idx on public.sp_reading_logs (book_id, logged_on desc);

create table public.sp_book_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id    uuid not null,
  body       text not null check (char_length(btrim(body)) between 1 and 20000),
  page_ref   text not null default '' check (char_length(page_ref) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (book_id, user_id) references public.sp_books (id, user_id) on delete cascade
);
create index sp_book_notes_book_idx on public.sp_book_notes (book_id, created_at desc);

-- ------------------------------------------------- Exame de consciência
-- PRIVADO. Guarda só o que o usuário escolhe guardar (observações e perguntas marcadas).
create table public.sp_exam_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  template_slug  text check (template_slug is null or char_length(template_slug) between 1 and 80),
  template_title text not null default '' check (char_length(template_title) <= 160),
  examined_on    date not null,
  marked         text[] not null default '{}' check (cardinality(marked) <= 200),
  notes          text not null default '' check (char_length(notes) <= 20000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index sp_exam_entries_user_date_idx on public.sp_exam_entries (user_id, examined_on desc);

-- ------------------------------------------------------------ Regra de vida
create table public.sp_rule_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 160),
  kind        text not null default 'other' check (kind in ('prayer', 'mass', 'reading', 'devotion', 'penance', 'exam', 'other')),
  frequency   text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekly', 'monthly')),
  weekdays    smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  time_of_day time,
  notes       text not null default '' check (char_length(notes) <= 1000),
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id),
  constraint sp_rule_items_weekdays_required check (frequency <> 'weekdays' or cardinality(weekdays) > 0)
);
create index sp_rule_items_user_idx on public.sp_rule_items (user_id, sort_order);

create table public.sp_rule_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id    uuid not null,
  logged_on  date not null,
  note       text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  foreign key (item_id, user_id) references public.sp_rule_items (id, user_id) on delete cascade,
  unique (item_id, logged_on)
);
create index sp_rule_logs_user_date_idx on public.sp_rule_logs (user_id, logged_on desc);

-- ------------------------------------------------- Registros sacramentais
-- PRIVADO e opcional. Não gera pontuação, sequência ou estatística.
create table public.sp_sacrament_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('confession', 'mass', 'communion', 'baptism', 'confirmation', 'marriage', 'holy_orders', 'anointing', 'other')),
  occurred_on date not null,
  place       text not null default '' check (char_length(place) <= 160),
  note        text not null default '' check (char_length(note) <= 10000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index sp_sacrament_records_user_date_idx on public.sp_sacrament_records (user_id, occurred_on desc);

-- -------------------------------------------------------- Diário espiritual
-- Separado do Diário geral (public.journal_entries): tabelas e telas distintas.
create table public.sp_journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '' check (char_length(title) <= 200),
  body       text not null default '' check (char_length(body) <= 100000),
  resolution text not null default '' check (char_length(resolution) <= 2000),
  entry_date date not null,
  tags       text[] not null default '{}' check (cardinality(tags) <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sp_journal_entries_user_date_idx on public.sp_journal_entries (user_id, entry_date desc);

-- ------------------------------------------------------ Anotações espirituais
create table public.sp_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '' check (char_length(title) <= 200),
  body       text not null default '' check (char_length(body) <= 100000),
  kind       text not null default 'thought' check (kind in ('thought', 'reference', 'quote', 'study', 'other')),
  source_ref text not null default '' check (char_length(source_ref) <= 300),
  tags       text[] not null default '{}' check (cardinality(tags) <= 20),
  pinned     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sp_notes_user_idx on public.sp_notes (user_id, pinned desc, updated_at desc);

-- ------------------------------------------------------ updated_at automático
do $$
declare t text;
begin
  foreach t in array array[
    'sp_settings', 'sp_prayers', 'sp_rosary_logs', 'sp_books', 'sp_book_notes', 'sp_exam_entries',
    'sp_rule_items', 'sp_sacrament_records', 'sp_journal_entries', 'sp_notes'
  ]
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;
end $$;

-- ------------------------------------------------------------ RLS (pessoais)
do $$
declare t text;
begin
  foreach t in array array[
    'sp_settings', 'sp_prayers', 'sp_prayer_favorites', 'sp_prayer_logs', 'sp_rosary_logs',
    'sp_books', 'sp_reading_logs', 'sp_book_notes', 'sp_exam_entries', 'sp_rule_items',
    'sp_rule_logs', 'sp_sacrament_records', 'sp_journal_entries', 'sp_notes'
  ]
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

-- ----------------------------------------------------- Realtime (sem os mais sensíveis)
do $$
declare t text;
begin
  foreach t in array array[
    'sp_settings', 'sp_prayers', 'sp_prayer_favorites', 'sp_prayer_logs', 'sp_rosary_logs',
    'sp_books', 'sp_reading_logs', 'sp_book_notes', 'sp_rule_items', 'sp_rule_logs',
    'sp_journal_entries', 'sp_notes'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; when undefined_object then null;
    end;
  end loop;
end $$;

-- =============================================================================
-- CALENDÁRIO LITÚRGICO — conteúdo compartilhável
--
-- Uma linha por festa FIXA (dia/mês), por calendário. O app calcula o ciclo
-- temporal (Páscoa, tempos, domingos, têmporas) e consulta esta tabela para o
-- santoral. Os calendários NUNCA são misturados: cada linha pertence a um só.
--   calendar = 'rit-1962'   Calendário Romano de 1962 (Missal de João XXIII)
--   calendar = 'novus-ordo' reservado para o calendário reformado (sem dados)
--
-- Escrita: apenas migrações / service_role. Usuários só leem.
-- A lista abaixo é CONSERVADORA (festas de classe I e II e poucas de classe III,
-- das quais há segurança sobre classe e cor). Santos de classe III/IV e
-- comemorações ficam para ser cadastrados a partir de um Ordo confiável.
-- =============================================================================
create table public.sp_liturgical_feasts (
  id         uuid primary key default gen_random_uuid(),
  calendar   text not null default 'rit-1962' check (calendar in ('rit-1962', 'novus-ordo')),
  month      smallint not null check (month between 1 and 12),
  day        smallint not null check (day between 1 and 31),
  name       text not null check (char_length(btrim(name)) between 1 and 200),
  rank       text not null check (rank in ('I', 'II', 'III', 'IV', 'commemoration')),
  color      text not null check (color in ('white', 'red', 'green', 'violet', 'black', 'rose')),
  note       text not null default '' check (char_length(note) <= 500),
  source     text not null default '' check (char_length(source) <= 300),
  created_at timestamptz not null default now(),
  unique (calendar, month, day, name)
);
create index sp_liturgical_feasts_md_idx on public.sp_liturgical_feasts (calendar, month, day);

alter table public.sp_liturgical_feasts enable row level security;
revoke all on public.sp_liturgical_feasts from anon;
revoke all on public.sp_liturgical_feasts from authenticated;
grant select on public.sp_liturgical_feasts to authenticated;
create policy sp_liturgical_feasts_read on public.sp_liturgical_feasts for select to authenticated using (true);

insert into public.sp_liturgical_feasts (calendar, month, day, name, rank, color, source) values
  ('rit-1962',  1,  1, 'Circuncisão do Senhor', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  1,  6, 'Epifania do Senhor', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  2,  2, 'Purificação da Bem-aventurada Virgem Maria', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  3, 19, 'São José, Esposo da Bem-aventurada Virgem Maria', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  3, 25, 'Anunciação do Senhor', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  6, 24, 'Natividade de São João Batista', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  6, 29, 'Santos Pedro e Paulo, Apóstolos', 'I', 'red', 'Missale Romanum 1962'),
  ('rit-1962',  7,  1, 'Preciosíssimo Sangue de Nosso Senhor Jesus Cristo', 'I', 'red', 'Missale Romanum 1962'),
  ('rit-1962',  7,  2, 'Visitação da Bem-aventurada Virgem Maria', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  8,  6, 'Transfiguração do Senhor', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  8, 15, 'Assunção da Bem-aventurada Virgem Maria', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  8, 22, 'Imaculado Coração da Bem-aventurada Virgem Maria', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  9,  8, 'Natividade da Bem-aventurada Virgem Maria', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  9, 14, 'Exaltação da Santa Cruz', 'II', 'red', 'Missale Romanum 1962'),
  ('rit-1962',  9, 15, 'Nossa Senhora das Dores', 'III', 'white', 'Missale Romanum 1962'),
  ('rit-1962',  9, 29, 'Dedicação de São Miguel Arcanjo', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 10,  7, 'Santíssimo Rosário da Bem-aventurada Virgem Maria', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 11,  1, 'Todos os Santos', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 11,  2, 'Comemoração de todos os fiéis defuntos', 'I', 'black', 'Missale Romanum 1962'),
  ('rit-1962', 11,  9, 'Dedicação da Arquibasílica do Santíssimo Salvador (Latrão)', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 11, 30, 'Santo André, Apóstolo', 'II', 'red', 'Missale Romanum 1962'),
  ('rit-1962', 12,  8, 'Imaculada Conceição da Bem-aventurada Virgem Maria', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 12, 21, 'São Tomé, Apóstolo', 'II', 'red', 'Missale Romanum 1962'),
  ('rit-1962', 12, 25, 'Natividade de Nosso Senhor Jesus Cristo', 'I', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 12, 26, 'Santo Estêvão, Protomártir', 'II', 'red', 'Missale Romanum 1962'),
  ('rit-1962', 12, 27, 'São João, Apóstolo e Evangelista', 'II', 'white', 'Missale Romanum 1962'),
  ('rit-1962', 12, 28, 'Santos Inocentes, Mártires', 'II', 'red', 'Missale Romanum 1962')
on conflict do nothing;

-- =============================================================================
-- Nova identidade visual: o tema escuro passa a ser o padrão para NOVOS usuários.
-- Quem já escolheu um tema continua com a sua escolha (apenas o default muda).
-- =============================================================================
alter table public.profiles alter column theme set default 'dark';
