# ADR 0001 — Stack principal

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
Separação do app atual (Vite + React + supabase-js) em frontend e backend com controle total, segurança e testabilidade.

## Decisão
- **Frontend:** Next.js 14 (App Router) + TypeScript strict + shadcn/ui + Tailwind
- **Backend:** NestJS + TypeScript strict
- **Banco:** Supabase Postgres (Team plan, backups diários + PITR)
- **Linguagem única (TS)** nos dois lados para compartilhar contratos

## Alternativas consideradas
- Remix (frontend): menos adoção, menos ecossistema.
- Fastify puro (backend): exigiria construir estrutura MVC manual que Nest já entrega.
- Rails/Django: quebraria reuso de tipos TS.

## Consequências
- Curva de Nest para quem vem de Express puro (baixa, bem documentado).
- App Router ainda tem pontas soltas em cache — aceitável.
- Compartilhamento de Zod schemas via workspace package.
