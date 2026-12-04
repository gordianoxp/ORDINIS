-- Teste pgTAP das políticas RLS da Vida Espiritual
-- Execute com: npx supabase test db
begin;
select plan(12);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@teste.local'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@teste.local');

-- Dados de B (como dono do banco, antes de trocar de papel)
insert into public.sp_exam_entries (user_id, template_title, examined_on, notes)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Decálogo', '2026-11-01', 'privado de B');
insert into public.sp_sacrament_records (user_id, kind, occurred_on)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'confession', '2026-11-01');
insert into public.sp_journal_entries (user_id, body, entry_date)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'diário de B', '2026-11-01');

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is((select count(*)::int from public.sp_exam_entries), 0, 'A não vê exames de B');
select is((select count(*)::int from public.sp_sacrament_records), 0, 'A não vê registros sacramentais de B');
select is((select count(*)::int from public.sp_journal_entries), 0, 'A não vê o diário espiritual de B');

select throws_ok(
  $$ insert into public.sp_notes (user_id, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'x') $$,
  '42501', null, 'A não consegue gravar anotação em nome de B'
);

-- A grava os próprios dados (user_id vem de auth.uid())
insert into public.sp_prayers (title, body) values ('Minha oração', 'texto');
select is((select count(*)::int from public.sp_prayers), 1, 'A grava e lê a própria oração');

-- Favorito aponta para UMA oração: ou da tradição ou pessoal, nunca as duas nem nenhuma
select throws_ok(
  $$ insert into public.sp_prayer_favorites (system_slug, prayer_id)
     values ('pai-nosso', (select id from public.sp_prayers limit 1)) $$,
  '23514', null, 'favorito não pode apontar para duas orações'
);
select throws_ok(
  $$ insert into public.sp_prayer_favorites default values $$,
  '23514', null, 'favorito precisa apontar para uma oração'
);

-- Relacionamento composto impede apontar para livro de outro usuário
select throws_ok(
  $$ insert into public.sp_reading_logs (book_id, logged_on) values ('00000000-0000-0000-0000-000000000000', '2026-11-01') $$,
  '23503', null, 'registro de leitura exige livro do próprio usuário'
);

-- Calendário litúrgico: leitura liberada, escrita bloqueada
select ok((select count(*)::int from public.sp_liturgical_feasts) > 0, 'usuário autenticado lê o calendário litúrgico');
select throws_ok(
  $$ insert into public.sp_liturgical_feasts (month, day, name, rank, color) values (1, 1, 'X', 'I', 'white') $$,
  '42501', null, 'usuário não escreve no calendário litúrgico compartilhado'
);

-- Anônimo sem acesso
reset role;
set local role anon;
select throws_ok($$ select * from public.sp_journal_entries $$, '42501', null, 'anônimo não lê o diário espiritual');
select throws_ok($$ select * from public.sp_exam_entries $$, '42501', null, 'anônimo não lê exames de consciência');

select * from finish();
rollback;
