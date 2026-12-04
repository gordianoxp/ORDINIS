-- Teste pgTAP das políticas RLS de public.profiles
-- Execute com: npx supabase test db
begin;
select plan(6);

-- Dois usuários de teste (o trigger cria os perfis)
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@teste.local'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@teste.local');

select is(
  (select count(*)::int from public.profiles),
  2,
  'trigger criou um perfil para cada usuário'
);

-- Como usuário A
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select count(*)::int from public.profiles),
  1,
  'A enxerga somente o próprio perfil'
);

update public.profiles set full_name = 'Hacker' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update public.profiles set full_name = 'Usuário A' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select is(
  (select full_name from public.profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Usuário A',
  'A consegue atualizar o próprio perfil'
);

select throws_ok(
  $$ insert into public.profiles (id) values ('cccccccc-cccc-cccc-cccc-cccccccccccc') $$,
  '42501',
  null,
  'A não consegue criar perfil para outro id'
);

-- Como usuário anônimo
reset role;
set local role anon;
select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'anônimo não tem acesso à tabela'
);

-- Confirma que a tentativa de A sobre B não surtiu efeito
reset role;
select is(
  (select full_name from public.profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  '',
  'o perfil de B permanece intacto'
);

select * from finish();
rollback;
