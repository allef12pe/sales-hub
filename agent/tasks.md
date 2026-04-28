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

## Dia 14 — 2026-04-28 (Admin Segmentos)

- ✅ **T-SEG-01** `packages/contracts/src/segmentos.ts` — schemas Zod completos · **C**
- ✅ **T-SEG-02** `SegmentosService` + `SegmentosController` + `SegmentosModule` · **C**
- ✅ **T-SEG-03** Endpoints: list, detail, create, update, delete, atributos · **C**
- ✅ **T-SEG-04** `segmentos.service.spec.ts` — 6 testes (106 total na API) · **C**
- ✅ **T-SEG-05** `use-segmentos.ts` hooks · **C**
- ✅ **T-SEG-06** `SegmentoConditionBuilder` component · **C**
- ✅ **T-SEG-07** `SegmentoFormDialog` component · **C**
- ✅ **T-SEG-08** `admin/segmentos/page.tsx` (substituiu placeholder) · **C**
- ✅ **T-SEG-09** MSW handlers + `segmentos-page.integration.test.tsx` (168 web tests) · **C**
- ✅ **T-SEG-10** Fix TS pre-existentes: TableRow forwardRef, permissao-editor, history pagination · **C**

**Estado:** API 106/106 · Web 168/168 · Lint 0/0 · TS limpo

---

---

## Dia 15 — 2026-04-28 (Reunião Realizada — form de feedback)

- ✅ **T-RR-01** `packages/contracts/src/reuniao-realizada.ts` — `LeadPerfilSchema`, `ReuniaoFeedbackBodySchema`, `ReuniaoFeedbackResponse`, `ListReunioesPendentesResponse` · **C**
- ✅ **T-RR-02** `apps/api/src/reunioes/reuniao-realizada.service.ts` — `findPendentes`, `findFeedback`, `saveFeedback` via `$queryRaw` · **C**
- ✅ **T-RR-03** Endpoints adicionais em `reunioes.controller.ts`: `GET /realizada/pendentes`, `GET /:id/feedback`, `PUT /:id/feedback` · **C**
- ✅ **T-RR-04** `reuniao-realizada.service.spec.ts` — 7 testes (113 total na API) · **C**
- ✅ **T-RR-05** Atualizar `reunioes.integration.spec.ts` para incluir mock de `ReuniaoRealizadaService` · **C**
- ✅ **T-RR-06** `apps/web/src/features/reuniao-realizada/hooks/use-reuniao-feedback.ts` · **C**
- ✅ **T-RR-07** `apps/web/src/features/reuniao-realizada/components/reuniao-feedback-form.tsx` (Tabs BANT/Comportamental/Negócio/Observações) · **C**
- ✅ **T-RR-08** `apps/web/src/app/(authenticated)/reuniao-realizada/[id]/page.tsx` (form de feedback) · **C**
- ✅ **T-RR-09** Seção "Aguardando preenchimento de perfil" adicionada ao `page.tsx` principal · **C**
- ✅ **T-RR-10** MSW handlers + `reuniao-realizada-page.integration.test.tsx` (11 novos tests → 179 total) · **C**

**Estado:** API 113/113 · Web 179/179 · Lint 0/0 · TS limpo

---

---

## Dia 16 — 2026-04-28 (Histórico Reuniões + Indicação)

- ✅ **T-HIST-01** `ListReunioesQuerySchema` estendido com `closerId`, `sdrId`, `source` · **C**
- ✅ **T-HIST-02** `reunioes.service.ts` — aplicar filtros `closerId`, `sdrId`, `source` no `findMany` · **C**
- ✅ **T-HIST-03** `reunioes.controller.ts` — adicionar `@ApiQuery` para novos filtros · **C**
- ✅ **T-HIST-04** `useReunioes` hook estendido com `closerId`, `sdrId`, `source` · **C**
- ✅ **T-HIST-05** `reuniao-history-table.tsx` — tabela paginada com filtros de busca + data range · **C**
- ✅ **T-HIST-06** `history/page.tsx` — atualizado para usar `ReuniaoHistoryTable` · **C**
- ✅ **T-HIST-07** `history-indicacao/page.tsx` — substituído placeholder com tabela filtrada por `source=indicacao` · **C**
- ✅ **T-HIST-08** `reuniao-history-table.integration.test.tsx` — 11 testes (190 total na Web) · **C**

**Estado:** API 113/113 · Web 190/190 · Lint 0/0 · TS limpo

---

---

## Dia 17 — 2026-04-28 (Comercial Funil)

- ✅ **T-FUN-01** `funil-chart.tsx` — `ConversionFunnel` (Recharts FunnelChart), `PipelineBarChart` (BarChart), `ConversionTable` · **C**
- ✅ **T-FUN-02** `comercial/funil/page.tsx` — substituído placeholder com KPIs + charts + tabela + date range filter · **C**
- ✅ **T-FUN-03** `ResizeObserver` mock adicionado ao `src/test/setup.ts` (fix para Recharts ResponsiveContainer em jsdom) · **C**
- ✅ **T-FUN-04** `funil-page.integration.test.tsx` — 11 testes (201 total na Web) · **C**

**Estado:** API 113/113 · Web 201/201 · Lint 0/0 · TS limpo

---

## Dia 18 — 2026-04-28 (Weekly Pages)

- ✅ **T-WEEK-01** `packages/contracts/src/metrics.ts` — `PreVendasWeeklySchema`, `CloserWeeklySchema` · **C**
- ✅ **T-WEEK-02** `apps/api/src/metrics/weekly.service.ts` — `preVendasWeekly`, `closerWeekly` via `$queryRaw` · **C**
- ✅ **T-WEEK-03** `weekly.service.spec.ts` — 8 testes (121 total na API) · **C**
- ✅ **T-WEEK-04** `metrics.controller.ts` — `GET prevendas/weekly` + `GET closer/weekly` · **C**
- ✅ **T-WEEK-05** `metrics.module.ts` — registrar `WeeklyService` · **C**
- ✅ **T-WEEK-06** `use-weekly-metrics.ts` hooks (`usePreVendasWeekly`, `useCloserWeekly`) · **C**
- ✅ **T-WEEK-07** `weekly-metrics-table.tsx` — `WeeklyPreVendasTable` + `WeeklyCloserTable` · **C**
- ✅ **T-WEEK-08** `prevendas/gerencial/weekly/page.tsx` — substituído placeholder · **C**
- ✅ **T-WEEK-09** `closer/gerencial/weekly/page.tsx` — substituído placeholder · **C**
- ✅ **T-WEEK-10** MSW handlers + `weekly-page.integration.test.tsx` (19 novos tests → 220 total) · **C**
- ✅ **T-WEEK-11** Fix `packages/config-typescript/nestjs.json` `ignoreDeprecations: "5.0"` (era "6.0") · **C**

**Estado:** API 121/121 · Web 220/220 · Lint 0/0 (new files) · TS limpo

---

## Dia 19 — 2026-04-28 (Custos Pages — Meta Ads)

- ✅ **T-CUSTO-01** `features/custos/components/custos-pending.tsx` — aviso credenciais + preview KPIs + chart placeholders · **C**
- ✅ **T-CUSTO-02** `comercial/custos/page.tsx` — substituído placeholder · **C**
- ✅ **T-CUSTO-03** `comercial/prevendas/gerencial/custos/page.tsx` — substituído placeholder · **C**
- ✅ **T-CUSTO-04** `comercial/closer/gerencial/custos/page.tsx` — substituído placeholder · **C**
- ✅ **T-CUSTO-05** `custos-pending.test.tsx` — 10 testes (236 total na Web) · **C**

**Estado:** API 121/121 · Web 236/236 · TS limpo
**Nota:** Implementação real depende de `META_ADS_ACCESS_TOKEN` + `META_ADS_ACCOUNT_ID` + `META_ADS_APP_ID`. Estrutura pronta em `features/custos/`.

---

## Pós-MVP (referência, não executar até 30/04)

- **T-SEC-01** Habilitar RLS em todas as tabelas `public`
- **T-SEC-02** Auditar funções `build_dynamic_where` / `build_filter_condition` contra SQL injection
- **T-MIG-{meetings,sales,metrics,presales,closer,settings,admin,integrations}** migrar cada domínio
- **T-QUAL-01** Remover `strictNullChecks: false` do legado
- **T-OBS-01** Dashboard de métricas (latência, erros) no Grafana/Sentry
