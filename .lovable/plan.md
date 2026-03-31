

# Filtros Dinâmicos com Pesquisa + Sem filtro de data

## Mudança vs plano anterior
Ambas as RPCs de listagem (campaigns e sources) agora retornam **todos os registros**, sem filtro de data.

## RPCs

### 1. `get_leads_distinct_campaigns` - SEM filtro de data
```sql
SELECT DISTINCT COALESCE(campaign, 'Sem Campanha') AS campaign
FROM analytics.leads_formulario
WHERE campaign IS NOT NULL
ORDER BY campaign
```
Sem parâmetros. Retorna todas as campanhas existentes.

### 2. `get_leads_distinct_sources` - SEM filtro de data
```sql
SELECT DISTINCT lf.source AS source_id, s.nome AS source_name
FROM analytics.leads_formulario lf
JOIN analytics.sources s ON lf.source = s.nutshell_id
WHERE lf.source IS NOT NULL
ORDER BY s.nome
```
Sem parâmetros. Retorna todas as sources existentes.

### 3. `get_leads_top_sources` - COM filtro de data (igual ao top_campaigns)
```sql
SELECT s.nome AS source, count(*)::bigint AS count
FROM analytics.leads_formulario lf
JOIN analytics.sources s ON lf.source = s.nutshell_id
WHERE lf.created_at BETWEEN start..end
  AND faturamento IN (MQL1 faturamentos)
GROUP BY s.nome ORDER BY count DESC LIMIT 10
```

## Frontend

### `src/hooks/useLeadsDashboard.ts`
- Adicionar 3 novas queries: `distinctCampaigns` (sem data), `distinctSources` (sem data), `topSources` (com data)
- `distinctCampaigns` e `distinctSources` ficam com `enabled: true` (sempre ativos, sem dependência de data)

### `src/components/comercial/LeadsFilters.tsx`
- Substituir os `<Select>` estáticos por Combobox (`Popover` + `Command`) com `CommandInput` para pesquisa por texto
- Receber props: `campaigns?: string[]`, `sources?: {source_id: string, source_name: string}[]`
- Callbacks: `onCampaignChange`, `onSourceChange`

### `src/components/comercial/TopCampaigns.tsx`
- Renomear título para "Top Campaigns / Sources"
- Adicionar `ToggleGroup` com opções "Campanha" e "Source"
- Receber nova prop `sourceData`
- Renderizar lista conforme toggle selecionado

### `src/pages/ComercialLeads.tsx`
- Passar novos dados do hook para `LeadsFilters` e `TopCampaigns`

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | 3 novas RPCs |
| `src/hooks/useLeadsDashboard.ts` | 3 novas queries + tipos |
| `src/components/comercial/LeadsFilters.tsx` | Combobox com pesquisa |
| `src/components/comercial/TopCampaigns.tsx` | Toggle Campaign/Source |
| `src/pages/ComercialLeads.tsx` | Passar novos dados |

