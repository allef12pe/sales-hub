

# Conectar Funil de Vendas a Dados Reais

## Contexto
O `FunnelChart` usa dados mock hardcoded. Precisamos trazer dados reais de 3 tabelas do schema `analytics`:
- **Leads/MQL**: já disponível via `get_leads_summary` (total e mql1+mql2+mql3)
- **RA**: `analytics.reuniao_agendada` — coluna `agendada_para` (2.196 registros, Fev-Mar 2026)
- **RR**: `analytics.reuniao` — coluna `data_realizada` (1.610 registros)
- **Won**: `analytics.wons` — coluna `data_won` (50 registros)
- **SQL**: = valor de RA (por enquanto)

## Alterações

### 1. Migration: criar RPC `get_funnel_data(start_date, end_date)`

Retorna uma linha com as contagens de cada etapa do funil:

```sql
CREATE OR REPLACE FUNCTION public.get_funnel_data(start_date text, end_date text)
RETURNS TABLE(leads bigint, mql bigint, sql_count bigint, ra bigint, rr bigint, won bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    -- Leads total
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz
       AND created_at <= (end_date || 'T23:59:59')::timestamptz),
    -- MQL (mql1 + mql2 + mql3)
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz
       AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND (
         faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
           '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
           '25 A 50 MILHOES','+50 MILHOES')
         OR (possui100k = true AND step_submitted IN (2, 3))
       )),
    -- SQL = RA (por enquanto)
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= start_date::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59')::timestamptz),
    -- RA
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= start_date::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59')::timestamptz),
    -- RR
    (SELECT count(*) FROM analytics.reuniao
     WHERE data_realizada >= start_date::timestamptz
       AND data_realizada <= (end_date || 'T23:59:59')::timestamptz),
    -- Won
    (SELECT count(*) FROM analytics.wons
     WHERE data_won >= start_date::timestamptz
       AND data_won <= (end_date || 'T23:59:59')::timestamptz)
$$;
```

### 2. Expandir `useLeadsDashboard.ts`
- Adicionar query para `get_funnel_data` com o mesmo `dateRange`
- Exportar tipo `FunnelData` e retornar `funnel` no hook

### 3. Atualizar `FunnelChart.tsx`
- Aceitar props: `data?: FunnelData`, `isLoading?: boolean`
- Construir `FUNNEL_STAGES` dinamicamente a partir dos dados
- Calcular percentuais de conversão entre etapas (MQL/Leads, SQL/MQL, etc.)
- Calcular Overall CV (Won/Leads)
- Exibir `<Skeleton />` quando `isLoading`
- Formatar números com `toLocaleString("pt-BR")`

### 4. Atualizar `ComercialLeads.tsx`
- Passar `funnel` e `isLoading` ao `FunnelChart`

## Arquivos
- **Migration**: criar RPC `get_funnel_data`
- **Editar**: `src/hooks/useLeadsDashboard.ts` (adicionar query funnel)
- **Editar**: `src/components/comercial/FunnelChart.tsx` (aceitar props dinâmicas)
- **Editar**: `src/pages/ComercialLeads.tsx` (passar dados ao FunnelChart)

