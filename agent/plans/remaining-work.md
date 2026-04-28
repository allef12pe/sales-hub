# Plano — Trabalho Restante (Dia 14+)

> **Contexto:** Migração Vite+Supabase → Next.js 14 + NestJS 10. Backend (FunilModule + PermissoesModule + LeadsModule + ReunioesModule + VendasModule + UsuariosModule + MetricsModule + AuthModule) e a maioria das páginas frontend já estão prontos. Restam **9 páginas** + polish.
>
> **Estado atual:** 32/41 páginas concluídas. API com 100/100 testes passando. Web com 160/160 testes passando. Lint API limpo (0 erros, 0 warnings).
>
> **Branch:** `develop`. **Worktree:** `.claude/worktrees/kind-haibt-270377`.

---

## Convenções (válidas para todos os Dias)

### Padrões de código

- **API services** — value import obrigatório para deps DI (`PrismaService`, `JwtService`, etc.) com `// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import` antes do import. Outros imports usar `import type`.
- **API services** — usar `$queryRaw` com `Prisma.sql` para evitar lock de DLL no Windows ao rodar `prisma generate`. Ver `permissoes.service.ts` e `funil.service.ts` como exemplo.
- **BigInt IDs** — sempre serializar como `.toString()` em respostas API.
- **Strict null** — `noUncheckedIndexedAccess: true` está ligado. Usar `rows[0]!` quando garantido (INSERT/UPDATE RETURNING) ou `for (const x of arr)` ao invés de índice numérico.
- **Contracts** — todo schema/tipo Zod novo vai em `packages/contracts/src/<dominio>.ts` e exporta via `index.ts`. Após mudança rodar `pnpm --filter @sales-hub/contracts build`.
- **Frontend hooks** — `apps/web/src/features/<dominio>/hooks/use-*.ts` usando `apiClient.get|post|put|delete`. NUNCA usar `fetch` direto.
- **Toast** — usar `sonner` (`import { toast } from "sonner"`).
- **Shadcn UI** — componentes ficam em `apps/web/src/shared/ui/`. Re-exportar via `index.ts`.

### Testes (obrigatório)

- **API** — `*.service.spec.ts` para cada novo service (Jest + mocks). Padrão `as unknown as PrismaService`.
- **Web** — `*.integration.test.tsx` para cada nova página (Vitest + Testing Library + MSW). Adicionar fixtures + handlers em `apps/web/src/test/msw/handlers.ts`.
- **Verificação** — após cada Dia, rodar:
  ```
  pnpm --filter @sales-hub/api exec jest --no-coverage
  pnpm --filter @sales-hub/api exec eslint src --max-warnings=0
  pnpm --filter @sales-hub/api exec tsc --noEmit
  pnpm --filter @sales-hub/web exec vitest run
  pnpm --filter @sales-hub/web exec tsc --noEmit
  ```

### DoD por dia

- ✅ Tudo verde nos 5 comandos acima
- ✅ Sem TODOs no código novo
- ✅ Página acessível via sidebar/rota correta
- ✅ Atualizar `agent/tasks.md` marcando o item como ✅

---

## Dia 14 — Admin Segmentos

**Objetivo:** CRUD de segmentos com condition builder (grupos AND/OR).

### Backend

Arquivos:
- `apps/api/src/segmentos/segmentos.service.ts`
- `apps/api/src/segmentos/segmentos.controller.ts`
- `apps/api/src/segmentos/segmentos.module.ts`
- `apps/api/src/segmentos/segmentos.service.spec.ts`

Tabelas (queries via `$queryRaw`):
- `analytics.segmentos` — id, nome, descricao, entidade_tipo, ativo
- `analytics.segmento_grupos` — id, segmento_id, ordem
- `analytics.segmento_condicoes` — id, grupo_id, atributo_id, operador, valor
- `analytics.entidade_atributos` — id, code, label, entidade_tipo, dado_tipo, operadores, opcoes

Endpoints:
- `GET /api/segmentos` — list
- `GET /api/segmentos/:id` — detail com grupos + condicoes
- `POST /api/segmentos` — create completo (segmento + grupos + condicoes em transação)
- `PUT /api/segmentos/:id` — update completo
- `DELETE /api/segmentos/:id`
- `GET /api/segmentos/atributos?tipo=lead|reuniao|won` — entidade_atributos

### Contracts

`packages/contracts/src/segmentos.ts`:
- `SegmentoCondicaoSchema` (atributoId, operador, valor)
- `SegmentoGrupoSchema` (ordem, condicoes)
- `SegmentoDetalheSchema` (id, nome, descricao, entidadeTipo, ativo, grupos)
- `UpsertSegmentoSchema`
- `EntidadeAtributoSchema` (id, code, label, dadoTipo, operadores, opcoes)
- `OPERATOR_LABELS` constant

### Frontend

Arquivos:
- `apps/web/src/features/configuracoes/hooks/use-segmentos.ts`
- `apps/web/src/features/configuracoes/components/segmento-condition-builder.tsx`
- `apps/web/src/features/configuracoes/components/segmento-form-dialog.tsx`
- `apps/web/src/app/(authenticated)/configuracoes/admin/segmentos/page.tsx`
- `apps/web/src/features/configuracoes/__tests__/segmentos-page.integration.test.tsx`

Referência legacy:
- `apps/web-legacy/src/pages/AdminSegmentos.tsx`
- `apps/web-legacy/src/components/configuracoes/SegmentoConditionBuilder.tsx`

UI:
- Tabela com nome/tipo/status + edit/delete
- Dialog com form: nome, descrição, entidade_tipo (Select), ativo (Switch)
- Condition builder com grupos OU condicoes E
- Operadores variam por dado_tipo (enum/boolean/numeric/text)

---

## Dia 15 — Reunião Realizada (form de feedback)

**Objetivo:** Página onde Closer registra resultado de uma reunião realizada (BANT, perfil do lead, dados de negócio).

### Backend

Arquivos:
- `apps/api/src/reunioes/reuniao-realizada.service.ts` (novo, no módulo existente)
- Endpoints adicionais em `reunioes.controller.ts`

Endpoints:
- `GET /api/reunioes/realizada/pendentes` — reuniões aguardando feedback (status realizada mas sem perfil)
- `GET /api/reunioes/:id/feedback` — busca perfil + observações
- `PUT /api/reunioes/:id/feedback` — upsert perfil do lead + dados da reunião
  - body: BANT (budget/authority/need/timing), personalidade, comunicação, motivação, gatilhos, dúvidas, objeções, pontos_conexao, concorrentes, expectativas, observação, ja_importou, pesquisou_servicos, cargo_empresa, valor_investimento, ramo_atuacao, perfil_negocio

Tabelas:
- `analytics.reuniao` (atualiza)
- `analytics.lead_perfil` (upsert por lead_id)

### Contracts

`packages/contracts/src/reuniao-realizada.ts`:
- `LeadPerfilSchema`
- `ReuniaoFeedbackSchema` (combina dados da reunião + perfil)

### Frontend

Arquivos:
- `apps/web/src/app/(authenticated)/reuniao-realizada/page.tsx` (lista)
- `apps/web/src/app/(authenticated)/reuniao-realizada/[id]/page.tsx` (detail/form)
- `apps/web/src/features/reuniao-realizada/hooks/use-reuniao-feedback.ts`
- `apps/web/src/features/reuniao-realizada/components/reuniao-feedback-form.tsx`
- `apps/web/src/features/reuniao-realizada/__tests__/*.integration.test.tsx`

UI:
- Lista de reuniões pendentes (cards/tabela)
- Form com 4 seções (Accordion): BANT, Perfil Comportamental, Dados Negócio, Observações
- Botão "Salvar e marcar como processada"

Referência legacy:
- `apps/web-legacy/src/pages/ReuniaoRealizada.tsx`
- `apps/web-legacy/src/pages/ReuniaoRealizadaDetail.tsx`

---

## Dia 16 — Reunião Realizada — Histórico + Histórico Indicação

**Objetivo:** Páginas de histórico de reuniões realizadas (geral + indicação).

### Backend

Endpoint:
- `GET /api/reunioes/realizada/historico?tipo=geral|indicacao&page=&pageSize=` — lista paginada

Filtro `tipo=indicacao` → filtra reuniões cujo lead tem `source = 'indicacao'`.

### Frontend

Arquivos:
- `apps/web/src/app/(authenticated)/reuniao-realizada/history/page.tsx`
- `apps/web/src/app/(authenticated)/reuniao-realizada/history-indicacao/page.tsx`
- `apps/web/src/features/reuniao-realizada/components/reuniao-history-table.tsx`
- Tests

UI:
- Tabela paginada com filtros (data, closer, sdr)
- Click em linha abre detail (ler-only)

Referência legacy:
- `apps/web-legacy/src/pages/ReuniaoRealizadaHistory.tsx`
- `apps/web-legacy/src/pages/ReuniaoRealizadaHistoryIndicacao.tsx`

---

## Dia 17 — Comercial Funil (visualização)

**Objetivo:** Visualização do funil de vendas (etapas → contagens) com Recharts.

### Backend

Endpoint (provavelmente já existe via `metrics`):
- `GET /api/metrics/leads` já retorna `porEtapa` — usar isto.
- Se necessário, novo: `GET /api/metrics/funil` — leads/RA/RR/Won por período com filtros de SDR/closer/segmento.

### Frontend

Arquivos:
- `apps/web/src/app/(authenticated)/comercial/funil/page.tsx` (atualmente placeholder)
- `apps/web/src/features/comercial/components/funil-chart.tsx`
- Tests

UI:
- FunnelChart (Recharts) com etapas + contagens
- Filtros: data range, SDR, closer, segmento
- Tabela de conversão entre etapas (% drop)

---

## Dia 18 — Weekly Pages (PreVendas + Closer)

**Objetivo:** Relatórios semanais de pré-vendas e closer.

### Backend

Arquivos:
- `apps/api/src/metrics/weekly.service.ts` (novo)
- Endpoints adicionais em `metrics.controller.ts`

Endpoints:
- `GET /api/metrics/prevendas/weekly?week=` — métricas RA/RR/NoShow agregadas por dia da semana
- `GET /api/metrics/closer/weekly?week=` — métricas RR/Won/Valor por dia da semana

### Frontend

Arquivos:
- `apps/web/src/app/(authenticated)/comercial/prevendas/gerencial/weekly/page.tsx`
- `apps/web/src/app/(authenticated)/comercial/closer/gerencial/weekly/page.tsx`
- Tests

UI:
- Date picker para semana
- Tabela 7 colunas (Dom-Sáb) × N linhas de métricas
- KPIs no topo

---

## Dia 19 — Custos Pages (Meta Ads) — **BLOQUEADO**

**Objetivo:** Páginas de análise de custos com integração Meta Ads.

### Pré-requisito

- Credenciais Meta Ads API (App ID + Token + Account ID)
- Variáveis de ambiente: `META_ADS_ACCESS_TOKEN`, `META_ADS_ACCOUNT_ID`

### Backend

- `apps/api/src/meta-ads/meta-ads.service.ts` (novo módulo)
- Wrapper sobre Graph API v18+
- Cache (Redis ou in-memory) para evitar rate limits

Endpoints:
- `GET /api/meta-ads/insights?dateFrom=&dateTo=&campaign=` — gastos por campanha
- `GET /api/custos/dashboard?dateFrom=&dateTo=` — combina Meta Ads + leads/RA/RR/Won internos

### Frontend

Arquivos:
- `apps/web/src/app/(authenticated)/comercial/prevendas/gerencial/custos/page.tsx`
- `apps/web/src/app/(authenticated)/comercial/closer/gerencial/custos/page.tsx`
- `apps/web/src/app/(authenticated)/comercial/custos/page.tsx`
- Componentes em `features/custos/`

UI:
- KPIs: ROAS, Faturamento, Faturamento Líquido, Ticket Médio
- Charts: Custo por Campanha, Custo por Lead Qualificado, Custo RA/RR/Won

Referência legacy:
- `apps/web-legacy/src/pages/ComercialCustos.tsx`
- `apps/web-legacy/src/pages/ComercialFunil.tsx` (mistura custos)
- `apps/web-legacy/src/components/custos/*`

**Se credenciais não disponíveis:** Manter como placeholder com mensagem "Aguardando credenciais Meta Ads".

---

## Dia 20 — Polish + E2E + Deploy

### Tasks

1. **Closer Follow** — manter placeholder (era placeholder no legado também). Adicionar comentário documentando.

2. **E2E Playwright suite** (`apps/web/e2e/`):
   - Login flow
   - CRUD de Lead (criar → editar → deletar)
   - Agendar reunião → registrar resultado → ver no histórico
   - Configurar permissão → verificar acesso
   - Editar funil (criar status, reordenar, deletar)

3. **Cleanup:**
   - Remover console.logs
   - Remover imports unused
   - Atualizar README do projeto
   - Verificar dark mode em todas as páginas novas

4. **Deploy validation:**
   - Build Docker da API + Web
   - Deploy em staging (`staging.dash.metodo12p.com.br`)
   - Smoke tests manuais
   - Deploy produção

5. **Atualizar `agent/tasks.md`** com status final.

---

## Riscos / Notas

- **Dia 19 bloqueado** → notificar usuário se credenciais Meta Ads não chegarem até Dia 18.
- **Tabelas analytics.segmentos** — confirmar schema antes de Dia 14 (pode ter colunas extras).
- **lead_perfil** — verificar se já existe registro pré-existente (legacy pode ter dados); usar UPSERT.
- **DLL lock Prisma** — sempre evitar `prisma generate` durante dev. Usar `$queryRaw`.
- **MSW handlers** — não esquecer de adicionar handlers para CADA novo endpoint, senão vitest falha.

---

## Como retomar

Ler este arquivo + `agent/tasks.md` + último arquivo modificado para contexto. Pegar o próximo dia não-concluído da lista acima.
