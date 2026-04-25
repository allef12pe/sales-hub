# ADR 0005 — ORM: Prisma

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
Nest precisa acessar o Postgres do Supabase com tipagem forte e migrations versionadas. O schema atual tem 102 migrations e ~131 objetos no schema `public`.

## Decisão
- **Prisma** como ORM.
- Schema inicial via `prisma db pull` (introspecção do estado atual do Supabase).
- Migrations novas geradas pelo Prisma (`prisma migrate dev`), coexistindo com as migrations SQL do Supabase em `supabase/migrations/` (que continuam sendo a fonte de verdade até a Fase 6).
- Conexão via **connection pooler** do Supabase (porta 6543, PgBouncer) em produção; direta (5432) em desenvolvimento para migrations.

## Alternativas consideradas
- **Drizzle ORM:** mais leve, SQL-first, mas menos maduro e DX inferior em relations complexas.
- **TypeORM:** decoradores acoplam ao Nest mas tem bugs conhecidos em queries complexas.
- **Kysely:** query builder puro, sem migrations — exigiria ferramenta separada.
- **supabase-js no back:** não resolve o problema (mesmas funções SECURITY DEFINER opacas).

## Consequências
- Prisma Client gerado precisa estar em `apps/api/node_modules/.prisma` → ajustar Dockerfile multi-stage.
- `schema.prisma` versionado no repo, **não editável diretamente** até Fase 6 (Supabase migrations mandam).
- Connection pooler exige `pgbouncer=true` na URL + `?connection_limit=1` em transações.
