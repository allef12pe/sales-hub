

# Fix: Criar RPC `get_leads_distinct_campaigns`

## Problema
A função `get_leads_distinct_campaigns` não foi criada na migração anterior. Apenas `get_leads_distinct_sources` e `get_leads_top_sources` foram criadas.

## Solução
Criar a RPC faltante via nova migração:

```sql
CREATE OR REPLACE FUNCTION public.get_leads_distinct_campaigns()
RETURNS TABLE(campaign text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT COALESCE(campaign, 'Sem Campanha') AS campaign
  FROM analytics.leads_formulario
  WHERE campaign IS NOT NULL
  ORDER BY campaign;
$$;
```

## Arquivo

| Arquivo | Ação |
|---------|------|
| Migration SQL | Criar RPC `get_leads_distinct_campaigns` |

