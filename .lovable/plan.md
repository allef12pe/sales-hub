

# Coluna "Total de Leads" na tabela Novos Leads

## Alteração em `src/components/comercial/AnalyticsLeads.tsx`

### Header da tabela
Alterar o array de colunas de `["Período", "MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"]` para `["Período", "Total de Leads", "MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"]`.

### Body da tabela
Após a célula `row.periodo`, adicionar uma nova `TableCell` que calcula o total: `row.mql1 + row.mql2 + row.mql3 + row.qualificado + row.desqualificado`. Estilizar com `font-bold text-foreground` para destaque.

## Arquivo
- **Editar**: `src/components/comercial/AnalyticsLeads.tsx`

