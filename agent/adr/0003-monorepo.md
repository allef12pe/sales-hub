# ADR 0003 — Monorepo com pnpm + Turborepo

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
Precisamos compartilhar contratos (Zod schemas, tipos) entre front e back sem publicar pacote npm.

## Decisão
Monorepo único com pnpm workspaces + Turborepo.

```
sales-hub/
├── apps/
│   ├── web/                 → Next.js (Dockerfile próprio)
│   ├── api/                 → NestJS (Dockerfile próprio)
│   └── web-legacy/          → Vite atual (temporário, descomissiona na Fase 7)
├── packages/
│   ├── contracts/           → Zod schemas + tipos compartilhados
│   ├── config-eslint/       → ESLint preset
│   └── config-typescript/   → tsconfig base
├── infra/
│   ├── docker/              → docker-compose.dev.yml, stack.prod.yml
│   └── traefik/             → referência de labels
├── agent/                   → docs SDD
└── supabase/                → migrations (mantido)
```

## Alternativas consideradas
- 2 repos separados: publicar `@sales-hub/contracts` no GHCR npm = fricção alta.
- Nx: mais poderoso, curva maior, overkill pro tamanho.
- Lerna: legado, Turborepo é o sucessor de fato.

## Consequências
- 1 `pnpm install` na raiz, um `turbo run build` constrói tudo.
- 2 containers Docker saindo de 1 repo (um Dockerfile por app).
- CI precisa de filtros para rodar só o que mudou (`turbo run ... --filter=...`).
