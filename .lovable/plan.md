

# Conectar Dados Reais na Página Individual do SDR

## Contexto
A página `/comercial/prevendas/individual/:id` usa 100% dados mock. O `:id` vem de `usuarios_provisorio.id`. Precisamos do `nutshell_id` do usuário para consultar as tabelas de analytics.

## Estrutura dos Dados

### Dados disponíveis no banco (por SDR via `nutshell_id`):
- **Reuniões Agendadas (RA)**: `analytics.reuniao_agendada` (campo `sdr_id`)
- **Reuniões Realizadas (RR)**: `analytics.reuniao` (campo `sdr_id`)
- **No-Shows**: `analytics.noshow` (campo `sdr_id`)
- **Wons**: `analytics.wons` (campo `sdr_id`)
- **BANTs**: `analytics.bant` (campo `sdr_id`)
- **Leads**: `analytics.leads_formulario` (campo `sdr_id`)
- **Tempos médios**: calculados via JOINs entre leads, bant, reuniao_agendada, wons
- **Info do usuário**: `analytics.usuarios_provisorio` (nome, foto, cargo, data_admissao)

### Dados que ficarão mock:
- **Metas trimestrais** (Performance Center): RR meta, RA meta, Assistência meta, No-Show meta
- **Gráficos históricos**: manter mock por enquanto (requerem dados de vários meses)

## Nova RPC: `get_sdr_individual_metrics`

Uma única RPC que retorna todas as métricas do SDR para um período:

```sql
CREATE FUNCTION public.get_sdr_individual_metrics(
  p_user_id integer,          -- usuarios_provisorio.id
  start_date text,
  end_date text
) RETURNS TABLE(
  nutshell_id integer,
  nome text,
  cargo text,
  photo_url text,
  data_admissao date,
  rr_count bigint,
  ra_count bigint,
  noshow_count bigint,
  won_count bigint,
  leads_total bigint,
  bant_total bigint,
  avg_tempo_agendamento numeric,  -- horas: lead→RA
  avg_tempo_contato numeric,      -- horas: lead→BANT
  avg_tempo_fechamento numeric    -- horas: lead→Won
)
```

Lógica:
1. Busca o `nutshell_id` do usuário pelo `p_user_id`
2. Filtra todas as tabelas de analytics pelo `sdr_id = nutshell_id` e período
3. Calcula tempos médios via JOINs com `leads_formulario`

## Seção "Indicadores do Mês Atual"

- Calcula automaticamente `start_date = primeiro dia do mês` e `end_date = hoje`
- Chama a mesma RPC com essas datas
- Sem comparação com mês anterior por enquanto (remover badges de change, ou deixar mock)

## Seção "Indicadores do Período"

- Usa o `PeriodFilter` já existente
- Chama a RPC com as datas selecionadas
- Remove filtros de Equipe e Canal (conforme solicitado)

## Seção "Efetividade + Conversão + No-Show"

- **Efetividade**: usa `leads_total` e `bant_total` da RPC (já existe o componente)
- **Conversão de Leads**: calcula `bant_total / leads_total * 100`
- **No-Show**: calcula `noshow_count / ra_count * 100`

## Alterações

| Arquivo | Ação |
|---------|------|
| Migration SQL | Criar `get_sdr_individual_metrics` |
| `src/hooks/useSdrIndividual.ts` | Novo hook que chama a RPC (mensal + período) |
| `src/pages/SdrIndividualDetail.tsx` | Reescrever: buscar dados reais, manter metas mock, remover MOCK_SDRS |

## Detalhes do Hook `useSdrIndividual`

```ts
function useSdrIndividual(userId: string) {
  // Query 1: dados do mês atual (auto-calculado)
  // Query 2: dados do período selecionado (dateRange state)
  // Query 3: info do usuário via useUsuarios ou query direta
}
```

## Detalhes da Página Refatorada

1. **Header**: busca nome/cargo/foto do `useUsuarios` + calcula tenure a partir de `data_admissao`
2. **Performance Center (barras)**: metas ficam hardcoded, valores atuais vêm da query mensal
3. **Indicadores do Mês**: 7 KPIs com dados reais da query mensal
4. **Filtro de Período**: `PeriodFilter` controlando `dateRange` state
5. **Indicadores do Período**: 7 KPIs com dados reais da query de período
6. **Efetividade/Conversão/No-Show**: dados reais
7. **Gráficos históricos**: mantém mock (dados mensais de vários meses requerem lógica adicional)

