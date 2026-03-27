

# Conectar Página de Leads a Dados Reais (`analytics.leads_formulario`)

## Contexto
A tabela `analytics.leads_formulario` tem ~20.700 registros (Jan-Mar 2026) com colunas: `created_at`, `faturamento`, `possui100k`, `step_submitted`, `campaign`, `source`, `sdr_id`, etc. Todos os gráficos da página usam dados mock hardcoded.

A tabela está no schema `analytics`, inacessível diretamente pelo Supabase JS client. Precisamos de RPCs `SECURITY DEFINER` no schema `public`.

## Estratégia: Múltiplas RPCs Pequenas

Em vez de uma RPC monolítica, criaremos **4 RPCs focadas** (mais fácil de manter e debugar):

1. **`get_leads_summary(start_date, end_date)`** → retorna `total`, `descarte`, `mql1`, `mql2`, `mql3` (para KPI cards + Classification Matrix)

2. **`get_leads_by_date(start_date, end_date)`** → retorna `[{date, total, mql1, mql2, mql3, descarte}]` (para Volume Chart + Seasonality modo Período)

3. **`get_leads_by_hour(start_date, end_date)`** → retorna `[{hour, count}]` (para Seasonality modo Horário)

4. **`get_leads_by_faturamento(start_date, end_date)`** → retorna `[{faturamento, count}]` (para RevenueDonut)

5. **`get_leads_top_campaigns(start_date, end_date)`** → retorna top 10 campanhas MQL1 `[{campaign, count}]` (para TopCampaigns)

## Alterações

### 1. Migration SQL
Criar as 5 RPCs acima com a lógica de classificação:
- **Descarte**: `(faturamento IS NULL OR faturamento IN ('NAO TEM','- 30 MIL','30 A 50 MIL')) AND (possui100k IS NULL OR possui100k = false)`
- **MQL1**: `faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL','500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES','25 A 50 MILHOES','+50 MILHOES')`
- **MQL2**: `possui100k = true AND step_submitted = 2`
- **MQL3**: `possui100k = true AND step_submitted = 3`

### 2. Criar `src/hooks/useLeadsDashboard.ts`
- Hook com React Query que chama as 5 RPCs em paralelo
- Recebe `dateRange: { from: Date, to: Date }` como parâmetro
- Retorna `{ summary, byDate, byHour, byFaturamento, topCampaigns, isLoading }`

### 3. Tornar `PeriodFilter` controlled
- Aceitar props opcionais `value` e `onChange` (backward-compatible)
- Quando fornecidos, usar como controlled component

### 4. Refatorar `ComercialLeads.tsx`
- Levantar estado do `dateRange` para esta página
- Chamar `useLeadsDashboard(dateRange)`
- Passar dados reais para cada componente via props

### 5. Atualizar componentes para aceitar dados via props (com fallback mock)

| Componente | Dados que recebe |
|---|---|
| KPI "Leads no Período" | `summary.total` |
| KPI "Taxa de Descarte" | `summary.descarte / summary.total * 100` |
| `ClassificationMatrix` | `summary.mql1, mql2, mql3, total, descarte` |
| `VolumeChart` | `byDate[]` |
| `SeasonalityHeatmap` | `byDate[]` + `byHour[]` |
| `TopCampaigns` | `topCampaigns[]` |
| `RevenueDonut` | `byFaturamento[]` agrupado em 3 faixas |

### 6. Skeleton loading
Exibir `<Skeleton />` enquanto `isLoading` em cada componente.

### 7. Filtros dinâmicos (Campanha + Source)
Os valores de campanha e source serão buscados direto da RPC ou mantidos estáticos por ora (próxima iteração).

## KPIs que NÃO serão conectados nesta fase
- **Taxa de Sucesso** e **Taxa SQL** dependem de dados de reuniões/wons (outra tabela)
- **Receita Média** depende de `analytics.wons`
- **FunnelChart** depende de múltiplas tabelas

Esses ficam com dados mock até conectarmos as próximas tabelas.

## Arquivos
- **Migration**: 5 RPCs no schema public
- **Criar**: `src/hooks/useLeadsDashboard.ts`
- **Editar**: `src/components/comercial/PeriodFilter.tsx`
- **Editar**: `src/pages/ComercialLeads.tsx`
- **Editar**: `src/components/comercial/ClassificationMatrix.tsx`
- **Editar**: `src/components/comercial/VolumeChart.tsx`
- **Editar**: `src/components/comercial/SeasonalityHeatmap.tsx`
- **Editar**: `src/components/comercial/TopCampaigns.tsx`
- **Editar**: `src/components/comercial/RevenueDonut.tsx`

