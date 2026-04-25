# Plano — Separação Front/Back (MVP até 2026-04-30)

**Escopo MVP (opção B):** Fundações + Auth ponta a ponta + domínio **Leads** migrado. Demais domínios permanecem no app legado (Vite) e migram pós-30/04 seguindo o mesmo padrão.

## Stack final (ver ADRs)

| Camada | Tecnologia | ADR |
|---|---|---|
| Frontend | Next.js 14 (App Router) + FSD + TanStack Query + Zustand + shadcn/ui | 0001, 0004 |
| Backend | NestJS (modular MVC + SOLID) + Zod DTOs | 0001 |
| ORM | Prisma (introspect do Supabase) | 0005 |
| Banco | Supabase Postgres (Team plan) | — |
| Auth | Supabase IdP (Google) → JWT Nest em cookie httpOnly | 0002 |
| Contratos | `packages/contracts` (Zod + tipos TS) | 0003 |
| Monorepo | pnpm workspaces + Turborepo | 0003 |
| Deploy | Docker Swarm (Contabo) + Traefik + GHCR + Portainer webhook | 0006 |
| Observabilidade | Pino (structured logs) + Sentry | — |

## Roteamento

- `dash.metodo12p.com.br` → `apps/web` (porta 3000, container `sales-hub-web`)
- `api.dash.metodo12p.com.br` → `apps/api` (porta 4000, container `sales-hub-api`)
- Cookie JWT com domínio `.dash.metodo12p.com.br` (compartilhado)

## Cronograma (6 dias)

| Dia | Data | Fase | Entregas-chave |
|---|---|---|---|
| 1 | 2026-04-24 | Fase 0 + 1 | T-SEC-00 (você executa) · Scaffold monorepo · CI mínimo |
| 2 | 2026-04-25 | Fase 2 | Nest scaffold · Prisma introspect · Dockerfile API · deploy staging |
| 3 | 2026-04-26 | Fase 3 | Next scaffold FSD · Dockerfile web · deploy staging · Traefik routing |
| 4 | 2026-04-27 | Fase 4 | Auth Google → JWT cookie (end-to-end) · guards · testes |
| 5 | 2026-04-28 | Fase 5a | Contracts + API Leads (CRUD) · telas Next (lista + detalhe + criar) |
| 6 | 2026-04-29 | Fase 5b | E2E Leads · feature flag · deploy produção |
| — | 2026-04-30 | Buffer | Validação final · demo |

## Fora de escopo (pós-30/04)

- Migração de Reuniões, Vendas, Métricas, Pré-vendas, Closer, Configurações, Admin, Integrações
- Expansão de RLS em todas as tabelas (`T-SEC-01`)
- Auditoria de funções `SECURITY DEFINER` (`T-SEC-02`)
- Remoção do app legado (Fase 7)

## Riscos

| Risco | Probabilidade | Mitigação |
|---|---|---|
| Google OAuth callback esbarrar em whitelist Traefik | Média | Testar em staging antes de prod; OAuth callback é browser-side → deve passar |
| Prisma introspect não capturar 100% do schema | Alta | Aceitar; domínios não migrados continuam no legado (sem Prisma) |
| Deploy Portainer webhook não disparar | Baixa | Fallback: `docker service update` manual via SSH |
| Supabase connection pooler limite de conexões | Baixa | Configurar `connection_limit=10` no Nest |
| Dev solo ficar bloqueado | Alta | Rollback = manter legado no ar; MVP roda em paralelo via feature flag |

## Definition of Done (MVP)

- [ ] `dash.metodo12p.com.br` servindo Next novo para usuários com feature flag habilitada
- [ ] `api.dash.metodo12p.com.br/health` responde 200
- [ ] Login Google funciona, cookie JWT emitido
- [ ] CRUD de Leads funcional (listar, criar, editar, deletar)
- [ ] E2E Playwright do fluxo de Leads verde
- [ ] Logs estruturados visíveis (console + Sentry)
- [ ] Rollback testado (voltar para tag anterior via Portainer)
