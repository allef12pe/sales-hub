

# Ticket Médio — Excluir Valores de Sinal

## Problema
Atualmente o Ticket Médio usa os mesmos campos de faturamento/contagem da CTE `valid_wons`, que inclui registros com `sinal = true` (quando não existe correspondente com sinal=false). Isso puxa valores parciais (ex: sinal de R$100 numa venda de R$1000) para a média, distorcendo o ticket médio para baixo.

## Solução
Adicionar uma segunda CTE `ticket_wons` na RPC `get_custos_data` que exclui completamente qualquer registro com `sinal = true`, e retornar 6 novos campos dedicados ao cálculo de ticket médio.

### 1. Migration — Alterar RPC `get_custos_data`
Adicionar CTE:
```sql
ticket_wons AS (
  SELECT w.valor, w.produto
  FROM analytics.wons w
  WHERE w.data_won >= start_date::timestamptz
    AND w.data_won <= (end_date || 'T23:59:59')::timestamptz
    AND (w.sinal IS NULL OR w.sinal = false)
    AND w.valor > 0
)
```

Adicionar 6 colunas ao retorno:
- `ticket_fat_total`, `ticket_fat_black`, `ticket_fat_xp` (somas sem sinal)
- `ticket_count_total`, `ticket_count_black`, `ticket_count_xp` (contagens sem sinal)

### 2. `src/hooks/useCustosDashboard.ts`
Mapear os 6 novos campos na interface `CustosData`.

### 3. `src/pages/ComercialFunil.tsx`
Passar os campos `ticket_*` ao `TicketMedioCard` em vez dos campos de faturamento geral.

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Alterar RPC `get_custos_data` — adicionar CTE `ticket_wons` e 6 campos |
| `src/hooks/useCustosDashboard.ts` | Mapear novos campos |
| `src/pages/ComercialFunil.tsx` | Usar campos ticket nas props do TicketMedioCard |

