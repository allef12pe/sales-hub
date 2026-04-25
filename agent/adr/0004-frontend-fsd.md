# ADR 0004 — Arquitetura Frontend: Feature-Sliced Design

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
App atual tem hooks customizados espalhados, sem separação clara de responsabilidades. Precisamos de estrutura que escale com domínios novos.

## Decisão
Adotar **Feature-Sliced Design (FSD)** em `apps/web/src/`:

```
src/
├── app/          → rotas Next (App Router), providers globais, layouts
├── pages/        → composição: junta widgets em uma página
├── widgets/      → blocos compostos (ex.: TabelaLeads, DashboardComercial)
├── features/     → ações do usuário (ex.: criar-lead, mover-stage)
├── entities/     → modelos de domínio (Lead, Reuniao, Venda) + hooks de leitura
└── shared/
    ├── ui/       → shadcn/ui, design system
    ├── api/      → client HTTP tipado (fetch wrapper)
    ├── lib/      → utilitários puros
    └── config/   → env, constantes
```

**Regra de dependência:** camada só importa de camadas **abaixo** dela. `features` importa de `entities` e `shared`, nunca o contrário.

## Stack complementar
- **TanStack Query** → estado de servidor
- **Zustand** → estado de cliente (UI, filtros, seleção)
- **React Hook Form + Zod** → formulários (schemas vêm de `packages/contracts`)
- **Vitest + Testing Library** → unit/component
- **Playwright** → E2E

## Alternativas consideradas
- Colocation por feature: bom até ~10 features, depois desorganiza.
- Atomic Design: foca em UI, não resolve domínio.
- Clean Architecture: overkill, excesso de indireção.

## Consequências
- Curva inicial: solo dev precisa internalizar as camadas. ESLint plugin `@feature-sliced/steiger` ajuda.
- PR atômico fica fácil: uma feature = uma pasta em `features/`.
