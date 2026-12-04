# Ordinis — Ordem para a vida.

Sistema de organização e gerenciamento pessoal (Life OS).
Módulos: tarefas, calendário, hábitos, constância, objetivos, projetos, finanças, diário e vida espiritual, sobre a identidade visual e a fundação (autenticação, perfil e RLS).

## Requisitos

- Node.js 20 ou superior
- Uma conta gratuita no [Supabase](https://supabase.com)

## 1. Criar o projeto no Supabase

1. Crie um projeto em supabase.com.
2. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable**.
   Nunca use a chave `service_role` no frontend.

## 2. Configurar o app

```bash
npm install
cp .env.example .env.local   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
```

## 3. Aplicar o banco de dados

**Opção A — SQL Editor (mais simples):** abra o arquivo
`supabase/migrations/20261119000001_foundation.sql`, cole no **SQL Editor** do painel e execute.

**Opção B — CLI:**

```bash
npx supabase init                       # cria supabase/config.toml (não apaga as migrações)
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
npm run db:types                        # regenera src/types/database.types.ts
```

**Etapa 2 — segunda migração:** aplique também
`supabase/migrations/20261120000001_dashboard_preferences.sql` (SQL Editor: cole o **conteúdo** do arquivo;
CLI: `npx supabase db push`). Ela adiciona ao perfil o estado do menu lateral e a disposição dos widgets.

**Etapa 3 — terceira migração:** aplique também
`supabase/migrations/20261121000001_routine_tasks_calendar_habits.sql`
(SQL Editor: abra o arquivo em um editor de texto, copie o **conteúdo** inteiro e cole; CLI: `npx supabase db push`).
Ela cria categorias, etiquetas, tarefas, eventos, hábitos e registros de hábitos, com RLS, e liga a sincronização em tempo real.
Sem ela, as telas de Tarefas, Calendário e Hábitos mostram um aviso de erro ao carregar.

## 4. Configurar a autenticação (painel do Supabase)

Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173` (em produção, o seu domínio)
- **Redirect URLs:** adicione
  `http://localhost:5173/entrar`, `http://localhost:5173/redefinir-senha` e `http://localhost:5173/configuracoes`
  (ou `http://localhost:5173/**` no desenvolvimento) e os equivalentes do domínio de produção.

Em **Authentication → Providers → Email**, mantenha **Confirm email** ativado (recomendado).
No plano gratuito o envio de e-mails tem limite por hora; para uso real, configure um SMTP próprio.

## 5. Publicar a função de exclusão de conta

```bash
npx supabase functions deploy delete-account
```

Sem essa função, o botão "Excluir minha conta" mostra um erro e a conta não é apagada.

## 6. Rodar

```bash
npm run dev        # http://localhost:5173
npm run typecheck  # checagem de tipos
npm test           # testes unitários (Vitest)
npm run build      # build de produção em dist/
npx supabase test db   # testes das políticas RLS (pgTAP; exige Supabase local com Docker)
```

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy.yml` faz o build e publica a cada push na branch `main`.
O app fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/` (o caminho base é detectado sozinho).

1. **Secrets do repositório** — *Settings → Secrets and variables → Actions → New repository secret*:
   `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (os mesmos valores do seu `.env.local`).
2. **Ativar o Pages** — *Settings → Pages → Build and deployment → Source: **GitHub Actions***.
3. **Supabase** — *Authentication → URL Configuration*:
   - **Site URL:** `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`
   - **Redirect URLs:** `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/**`
   Sem isso, os links dos e-mails (confirmar cadastro, recuperar senha) não voltam para o app.
4. Faça o push e acompanhe em *Actions*. O primeiro deploy leva cerca de 1–2 minutos.

Observações: o `404.html` (cópia do `index.html`, gerada no workflow) permite abrir/recarregar rotas
como `/tarefas` direto. Nunca envie `.env.local` ao repositório (já está no `.gitignore`).

## Celular

A interface é pensada primeiro para o celular: barra de atalhos fixa na parte de baixo (Dashboard, Tarefas, Calendário, Hábitos e **Mais**, que abre o menu completo), janelas de edição em formato de folha colada embaixo, alvos de toque de 44 px, campos com 16 px (sem zoom automático no iOS) e respeito à área segura (entalhe e barra de gestos). No iPhone, use *Compartilhar → Adicionar à Tela de Início* para abrir o Ordinis como app.

## Estrutura

```
supabase/
  migrations/   SQL versionado (profiles, trigger, RLS, bucket de avatares)
  functions/    Edge Functions (delete-account)
  tests/        testes pgTAP das políticas RLS
src/
  app/          App, rotas e layout
  components/   ui/ (base) e shared/ (globais: toast, erro, loader)
  features/     auth, profile, settings, dashboard, tasks, calendar, habits, reminders, modules
  lib/          cliente Supabase, validação de ambiente, utilitários
  styles/       tokens de tema (claro/escuro)
  types/        tipos do banco
```

## Como funciona (Etapa 3)

- **Datas e fusos:** o dia é calculado no fuso horário do seu perfil (Configurações). Compromissos são guardados em UTC e exibidos nesse fuso.
- **Tarefas recorrentes:** ao concluir, a próxima ocorrência é criada automaticamente.
- **Eventos recorrentes:** a série é expandida na tela; editar altera toda a série (edição de uma única ocorrência não existe ainda).
- **Excluir** tarefas, eventos e hábitos é reversível pelo aviso "Desfazer". A limpeza definitiva automática será tratada na etapa de publicação.
- **Lembretes:** aparecem dentro do app (e como notificação do navegador, se permitido) enquanto o Ordinis estiver aberto. Avisos com o app fechado exigem notificações push (etapa futura).
- **Sincronização:** mudanças feitas em outro dispositivo aparecem sozinhas (Supabase Realtime).

## Segurança (resumo)

- RLS ativada em `profiles`: cada usuário lê e altera somente o próprio perfil. Anônimos não têm acesso.
- Tarefas, eventos e hábitos: RLS em todas as tabelas e chaves estrangeiras compostas (id + usuário), que impedem apontar para dados de outra pessoa.
- Avatares em bucket **privado**, com políticas por pasta (`<user_id>/…`) e exibição por URL assinada.
- Fontes (Newsreader e Instrument Sans) são servidas pelo próprio app via `@fontsource`, sem chamadas a terceiros.
- Chave `service_role` usada apenas dentro da Edge Function, nunca no navegador.
- Ao sair, o cache de dados em memória é descartado.
- No navegador fica salvo apenas o token de sessão (gerenciado pelo Supabase) e uma cópia do tema, para evitar "flash" visual.

---

## Vida Espiritual

Módulo completo em `src/features/spiritual/`, integrado ao Supabase (migração `20261128000001_spiritual_life.sql`) e ao menu principal.

| Seção | Rota | O que faz |
| --- | --- | --- |
| Painel | `/vida-espiritual` | Liturgia do dia, regra de hoje, Rosário do dia, orações para agora, leituras, próximas celebrações |
| Orações | `/oracoes` | Biblioteca por categoria (inclui latim), busca, favoritas, orações pessoais, registro de recitação |
| Santo Rosário | `/rosario` | Mistérios (esquema tradicional ou com Luminosos), recitação guiada, histórico |
| Calendário litúrgico | `/calendario-liturgico` | Calendário romano de **1962**: tempo, classe, cor, comemorações |
| Leituras | `/leituras` | Livros, progresso, metas, histórico e anotações |
| Exame de consciência | `/exame-de-consciencia` | Roteiros, perguntas marcadas, observações, histórico **privado** |
| Regra de vida | `/regra-de-vida` | Práticas personalizadas, frequência, horário, registros |
| Sacramentos | `/sacramentos` | Registros pessoais **privados** e opcionais |
| Diário | `/diario` | Diário separado do Diário geral |
| Anotações | `/anotacoes` | Pensamentos, citações, referências, estudos |

### Decisões importantes

- **Conteúdo religioso no código, dados pessoais no banco.** Orações da tradição, mistérios do Rosário e roteiros de exame ficam em `content/` (revisáveis por controle de versão, com `source` em cada oração). Só entram textos de fidelidade conhecida; o que não estiver lá, o usuário cadastra em "Minhas orações".
- **Calendário de 1962, sem mistura.** O ciclo temporal (Páscoa, tempos, domingos, Têmporas) é calculado em `lib/liturgy.ts`. O santoral fixo vem da tabela compartilhada `sp_liturgical_feasts` (coluna `calendar`; `novus-ordo` reservado e sem dados). A lista inicial é **conservadora** (festas de I e II classe e poucas de III). Para ampliar, insira novas linhas por migração ou `service_role` a partir de um Ordo confiável. Ocorrência/translação é simplificada e sinalizada na tela ("conferir no Ordo").
- **Privacidade.** Toda tabela pessoal tem RLS por `user_id`; `anon` sem acesso. Exame de consciência e registros sacramentais **não** entram no Realtime, no Dashboard, em estatísticas ou em IA. Exclusões nesse módulo são definitivas (com confirmação).
- **Sem gamificação.** Nenhuma sequência, pontuação, ranking ou contagem comparativa no módulo.

### Testes

- `src/features/spiritual/lib/*.test.ts` (vitest): Páscoa, Advento, Têmporas, precedência de festas, Rosário, leituras, regra de vida.
- `supabase/tests/spiritual_rls.test.sql` (pgTAP): isolamento entre usuários, catálogo litúrgico somente leitura, integridade dos relacionamentos.

## Identidade visual (Futuristic Premium · intensidade moderada)

Tudo passa por tokens em `src/styles/index.css`. Tema escuro é o padrão para novos usuários (a migração altera apenas o *default* de `profiles.theme`); o claro é uma versão refinada com os mesmos acentos. Utilitários: `.card-surface` (camadas e profundidade), `.glass` (vidro moderado), `.btn-gradient`, `.ambient` (iluminação), `.gradient-text`, `.gold-rule`.
