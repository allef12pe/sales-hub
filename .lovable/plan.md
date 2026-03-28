

# Leads por Anúncio (Top 5) — Gráfico Dinâmico com Filtros

## Resumo
Substituir o gráfico estático `LeadsCampanhaChart` por um componente dinâmico que:
1. Busca dados reais da tabela `leads_formulario` agrupados por `campaign`
2. Permite ordenar por classificação: MQL1, MQL2, MQL3, Qualificado ou Desqualificado
3. Permite ordenar por maior ou menor quantidade
4. Exibe Top 5 (não mais Top 15)
5. Renomeia para "Leads por Anúncio (Top 5)"

## Alterações

### 1. Nova RPC `get_leads_by_campaign_classified`
Cria uma função que retorna, para cada `campaign`, a contagem de MQL1, MQL2, MQL3, qualificado (MQL1+MQL2+MQL3) e desqualificado, usando a mesma lógica de classificação das RPCs existentes. Retorna **todas** as campanhas no período (sem limite), para que a ordenação e limite sejam feitos no frontend.

Colunas retornadas: `campaign text, mql1 bigint, mql2 bigint, mql3 bigint, desqualificado bigint, total bigint`

### 2. Reescrever `LeadsCampanhaChart.tsx`
- Recebe `dateRange` como prop (from/to)
- Chama a nova RPC via `useQuery`
- Dois selects no header:
  - **Ordenar por**: MQL1 | MQL2 | MQL3 | Qualificado | Desqualificado (default: Total/Qualificado)
  - **Ordem**: Maior → Menor | Menor → Maior
- Ordena os dados no frontend pela coluna selecionada e direção, pega os Top 5
- Mantém o visual atual (barras horizontais empilhadas, mesmas cores)

### 3. Atualizar `ComercialFunil.tsx`
- Passar `dateRange` como prop ao `LeadsCampanhaChart`

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Criar RPC `get_leads_by_campaign_classified` |
| `src/components/custos/LeadsCampanhaChart.tsx` | Reescrever com dados dinâmicos e filtros |
| `src/pages/ComercialFunil.tsx` | Passar `dateRange` ao componente |

