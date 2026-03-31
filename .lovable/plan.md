

# Fix: Filtros de Data/Campaign/Source Quebrados + Funil Dinâmico

## Problemas Encontrados

### 1. Nenhum dado retorna ao filtrar
Todas as 6 RPCs têm **duas versões** no banco: a antiga (2 parâmetros) e a nova (4 parâmetros com defaults). O PostgREST não consegue resolver a ambiguidade (erro `PGRST203`) e retorna status 300. Solução: **DROP** das versões antigas antes de recriar.

### 2. Funil não filtra por Campaign/Source
As subqueries de `reuniao_agendada`, `reuniao` e `wons` na RPC `get_funnel_data` não fazem JOIN com `leads_formulario`, então ignoram os filtros. Solução: adicionar `JOIN analytics.leads_formulario` via `lead_id` nas 3 subqueries.

---

## Solução: 1 migração SQL

### SQL da migração

1. **DROP** das 6 funções antigas (2 parâmetros):
```sql
DROP FUNCTION IF EXISTS public.get_leads_summary(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_date(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_hour(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_faturamento(text, text);
DROP FUNCTION IF EXISTS public.get_leads_top_campaigns(text, text);
DROP FUNCTION IF EXISTS public.get_funnel_data(text, text);
```

2. **Recriar `get_funnel_data`** com JOINs nas subqueries de RA, RR e WON:
```sql
-- RA (reuniao_agendada)
SELECT count(*) FROM analytics.reuniao_agendada ra
  JOIN analytics.leads_formulario lf ON lf.lead_id = ra.lead_id
WHERE ra.agendada_para BETWEEN start..end
  AND (p_campaign IS NULL OR lf.campaign = p_campaign)
  AND (p_source IS NULL OR lf.source = p_source)

-- RR (reuniao)
SELECT count(*) FROM analytics.reuniao r
  JOIN analytics.leads_formulario lf ON lf.lead_id = r.lead_id
WHERE r.data_realizada BETWEEN start..end
  AND (p_campaign IS NULL OR lf.campaign = p_campaign)
  AND (p_source IS NULL OR lf.source = p_source)

-- WON (wons)
SELECT count(*) FROM analytics.wons w
  JOIN analytics.leads_formulario lf ON lf.lead_id = w.lead_id
WHERE w.data_won BETWEEN start..end
  AND (p_campaign IS NULL OR lf.campaign = p_campaign)
  AND (p_source IS NULL OR lf.source = p_source)
```

As demais 5 RPCs são recriadas identicamente (já estão corretas, só precisam que a versão antiga seja removida).

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | DROP 6 funções antigas + recriar `get_funnel_data` com JOINs |

Nenhuma alteração no frontend necessária — o hook já passa os parâmetros corretamente.

