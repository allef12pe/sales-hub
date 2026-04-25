# Tasks — MVP até 2026-04-30

Checklist executável. IDs estáveis (não renumerar). Quem executa: **U** = você, **C** = Claude, **U+C** = pareado.

Legenda: ⬜ pendente · 🟡 em andamento · ✅ concluído · ⏸ bloqueado

---

## Dia 1 — 2026-04-24 (Fase 0 + Fase 1)

### Fase 0 — Segurança urgente
- ⬜ **T-SEC-00** Rotacionar chaves Supabase expostas e higienizar `.env` · **U** (runbook em `runbooks/T-SEC-00-rotate-keys.md`)
- ⬜ **T-SEC-00b** Verificar backup Supabase (plano Team → confirmar PITR ativo) · **U**
- ⬜ **T-SEC-00c** Remover `.env` do histórico git (`git filter-repo`) · **U+C**

### Fase 1 — Fundações do monorepo
- ⬜ **T-INFRA-01** Criar estrutura `apps/` + `packages/` + `infra/` · **C**
- ⬜ **T-INFRA-02** Configurar pnpm workspaces + Turborepo (`pnpm-workspace.yaml`, `turbo.json`) · **C**
- ⬜ **T-INFRA-03** `packages/config-typescript` (tsconfig base strict) · **C**
- ⬜ **T-INFRA-04** `packages/config-eslint` (preset compartilhado) · **C**
- ⬜ **T-INFRA-05** Mover código Vite atual para `apps/web-legacy/` preservando histórico (`git mv`) · **C**
- ⬜ **T-INFRA-06** `packages/contracts` vazio com estrutura (convenções em `contracts/README.md`) · **C**
- ⬜ **T-INFRA-07** GitHub Actions: lint + typecheck em PR · **C**
- ⬜ **T-INFRA-08** `.env.example` na raiz + `.gitignore` reforçado · **C**

**Porta do dia:** `pnpm install && pnpm turbo run lint` passa. Legado continua buildando.

---

## Dia 2 — 2026-04-25 (Fase 2 — Backend scaffold)

- ⬜ **T-API-01** Criar `apps/api` com Nest CLI · **C**
- ⬜ **T-API-02** Configurar ESLint + TS strict herdando dos packages · **C**
- ⬜ **T-API-03** `PrismaModule` + `schema.prisma` via `prisma db pull` · **C**
- ⬜ **T-API-04** `HealthModule` (`GET /health`) · **C**
- ⬜ **T-API-05** Logger Pino + middleware de request-id · **C**
- ⬜ **T-API-06** Swagger em `/docs` + `nestjs-zod` para DTOs · **C**
- ⬜ **T-API-07** Sentry SDK (env-guarded) · **C**
- ⬜ **T-API-08** `apps/api/Dockerfile` multi-stage (build → prune → runtime) · **C**
- ⬜ **T-API-09** Workflow GH Actions: build + push GHCR para `api` · **C**
- ⬜ **T-API-10** Stack Portainer de staging com `api.staging.dash.metodo12p.com.br` · **U+C**

**Porta:** `curl https://api.staging.dash.metodo12p.com.br/health` retorna 200.

---

## Dia 3 — 2026-04-26 (Fase 3 — Frontend scaffold)

- ⬜ **T-WEB-01** Criar `apps/web` com `create-next-app` (App Router, TS, Tailwind) · **C**
- ⬜ **T-WEB-02** Estrutura FSD (`src/app`, `pages`, `widgets`, `features`, `entities`, `shared`) · **C**
- ⬜ **T-WEB-03** Portar shadcn/ui components.json + theme · **C**
- ⬜ **T-WEB-04** TanStack Query provider + Zustand store base · **C**
- ⬜ **T-WEB-05** `shared/api/client.ts` (fetch wrapper tipado lendo de `packages/contracts`) · **C**
- ⬜ **T-WEB-06** Página "/" pública + página "/dashboard" protegida (stub) · **C**
- ⬜ **T-WEB-07** `apps/web/Dockerfile` multi-stage (`output: standalone`) · **C**
- ⬜ **T-WEB-08** Workflow GH Actions: build + push GHCR para `web` · **C**
- ⬜ **T-WEB-09** Stack Portainer de staging com `staging.dash.metodo12p.com.br` · **U+C**

**Porta:** `staging.dash.metodo12p.com.br` abre página Next e consegue chamar `api.staging/health`.

---

## Dia 4 — 2026-04-27 (Fase 4 — Auth)

- ⬜ **T-AUTH-01** `packages/contracts/auth.ts` schemas Zod (LoginResponse, MeResponse) · **C**
- ⬜ **T-AUTH-02** Nest `AuthModule`: endpoint `POST /auth/google/callback` · **C**
- ⬜ **T-AUTH-03** Validar token Google via Supabase IdP, buscar/criar usuário no banco · **C**
- ⬜ **T-AUTH-04** Emitir access JWT (15min) + refresh JWT (7d) em cookie httpOnly · **C**
- ⬜ **T-AUTH-05** Endpoint `POST /auth/refresh` + `POST /auth/logout` · **C**
- ⬜ **T-AUTH-06** `JwtAuthGuard` + `@CurrentUser()` decorator · **C**
- ⬜ **T-AUTH-07** Endpoint `GET /auth/me` protegido · **C**
- ⬜ **T-AUTH-08** Next middleware: ler cookie, redirecionar `/` ↔ `/dashboard` · **C**
- ⬜ **T-AUTH-09** Botão "Entrar com Google" → inicia fluxo OAuth Supabase → callback API · **C**
- ⬜ **T-AUTH-10** Testes: unit dos guards + E2E Playwright do login · **C**

**Porta:** usuário faz login Google, cookie httpOnly é setado, `/dashboard` abre, `/auth/me` retorna dados.

---

## Dia 5 — 2026-04-28 (Fase 5a — Domínio Leads)

- ⬜ **T-LEAD-01** `packages/contracts/leads.ts` schemas Zod (Lead, CreateLeadInput, UpdateLeadInput, ListLeadsQuery) · **C**
- ⬜ **T-LEAD-02** Nest `LeadsModule`: controller + service + repository (Prisma) · **C**
- ⬜ **T-LEAD-03** Endpoints: `GET /leads`, `GET /leads/:id`, `POST /leads`, `PATCH /leads/:id`, `DELETE /leads/:id` · **C**
- ⬜ **T-LEAD-04** Paginação + filtros equivalentes ao app legado · **C**
- ⬜ **T-LEAD-05** Testes unit do service · **C**
- ⬜ **T-LEAD-06** `entities/lead` no Next (hooks `useLead`, `useLeads`) · **C**
- ⬜ **T-LEAD-07** `features/create-lead`, `features/edit-lead`, `features/delete-lead` · **C**
- ⬜ **T-LEAD-08** `widgets/leads-table` + `widgets/lead-detail` · **C**
- ⬜ **T-LEAD-09** Páginas `/leads` e `/leads/[id]` · **C**

**Porta:** CRUD de Leads funcional em staging.

---

## Dia 6 — 2026-04-29 (Fase 5b — Validação + Prod)

- ⬜ **T-LEAD-10** E2E Playwright: criar → editar → deletar lead · **C**
- ⬜ **T-LEAD-11** Feature flag `NEXT_PUBLIC_FLAG_NEW_LEADS` no legado + no novo · **C**
- ⬜ **T-LEAD-12** Comparação de paridade: rodar mesmas queries no legado e no novo · **U+C**
- ⬜ **T-INFRA-09** Stack Portainer de **produção** (`dash.metodo12p.com.br`, `api.dash.metodo12p.com.br`) · **U+C**
- ⬜ **T-INFRA-10** Deploy produção com flag desligada por padrão · **U+C**
- ⬜ **T-INFRA-11** Runbook de rollback (`runbooks/rollback.md`) · **C**
- ⬜ **T-INFRA-12** Habilitar flag para sua conta → validação manual · **U**

**Porta do MVP:** fluxo de Leads completo em produção para pelo menos 1 usuário.

---

## Pós-MVP (referência, não executar até 30/04)

- **T-SEC-01** Habilitar RLS em todas as tabelas `public`
- **T-SEC-02** Auditar funções `build_dynamic_where` / `build_filter_condition` contra SQL injection
- **T-MIG-{meetings,sales,metrics,presales,closer,settings,admin,integrations}** migrar cada domínio
- **T-QUAL-01** Remover `strictNullChecks: false` do legado
- **T-OBS-01** Dashboard de métricas (latência, erros) no Grafana/Sentry
