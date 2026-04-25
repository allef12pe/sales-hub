# Sales Hub

Monorepo do Sales Hub — separação em frontend (Next.js) e backend (NestJS) sobre Supabase Postgres.

Documentação viva em [`agent/`](agent/README.md). Plano atual em [`agent/plan.md`](agent/plan.md).

## Estrutura

```
apps/
  web/          → Next.js 14 (App Router) — em construção
  api/          → NestJS — em construção
  web-legacy/   → app original Vite (em descomissionamento, Fase 7)
packages/
  contracts/         → schemas Zod compartilhados
  config-typescript/ → tsconfig base
  config-eslint/     → preset ESLint
infra/
  docker/      → stack files Swarm
  traefik/     → referência de labels
agent/         → docs SDD (constitution, plan, tasks, ADRs, runbooks)
supabase/      → migrations (fonte de verdade até Fase 6)
```

## Desenvolvimento

```bash
pnpm install
pnpm dev          # roda todos os apps em paralelo
pnpm lint
pnpm typecheck
pnpm test
```

Node >= 20.10 (ver `.nvmrc`) · pnpm 9 · Docker para rodar containers locais.

## Stack

Ver [`agent/plan.md`](agent/plan.md) e ADRs em [`agent/adr/`](agent/adr/).
