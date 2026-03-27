

# Conectar Faturamento, Ticket Médio e ROAS com Dados Reais

## Abordagem

Criar uma RPC `get_custos_data` que retorna faturamento total, ticket médio por produto e contagem de WONs, aplicando a regra do SINAL. O ROAS será calculado no frontend dividindo o faturamento pelo `totalSpend` da Meta (já disponível via `useMetaAds`).

### Regra do SINAL (SQL)
Para cada WON com `sinal = true`, verificar se existe outra linha da mesma `lead_id` com `sinal = false`. Se existir, ignorar a linha do sinal (o valor cheio já está contado). Se não existir, considerar o valor do sinal. Na prática, o SQL filtra com:
```sql
WHERE (sinal IS NULL OR sinal = false)
   OR (sinal = true AND NOT EXISTS (
        SELECT 1 FROM analytics.wons w2 
        WHERE w2.lead_id = w.lead_id AND w2.sinal = false
      ))
```

## Etapas

### 1. Migration: criar RPC `get_custos_data`
Recebe `start_date` e `end_date`. Retorna:
- `faturamento_total` (numeric) — soma de todos os WONs válidos
- `faturamento_black` (numeric) — soma dos WONs com `produto = 'BLACK'`
- `faturamento_xp` (numeric) — soma dos WONs com `produto = 'XP'`
- `won_count` (bigint) — total de WONs válidos
- `won_count_black` (bigint) — WONs BLACK
- `won_count_xp` (bigint) — WONs XP
- `meta_global` (numeric) — valor da meta de `dashboard_campaigns`

Ticket médio = faturamento / count (calculado no frontend).

### 2. Criar hook `useCustosDashboard`
Chama a RPC com as datas do filtro. Retorna os valores + loading state.

### 3. Atualizar `FaturamentoCard`
Recebe `faturamento`, `metaGlobal` como props. Exibe valor real e barra de progresso `faturamento / metaGlobal`.

### 4. Atualizar `TicketMedioCard`
Recebe `faturamentoBlack`, `wonCountBlack`, `faturamentoXp`, `wonCountXp`, `faturamentoTotal`, `wonCountTotal`. Calcula ticket médio por produto.

### 5. Atualizar `RoasCard`
Recebe `faturamentoTotal` e `totalSpend` (da Meta). ROAS = faturamento / spend. O investimento total exibido = `totalSpend`.

### 6. Atualizar `ComercialCustos`
Chama `useCustosDashboard` com as datas do filtro e passa os valores para os 3 cards como props.

## Arquivos
| Arquivo | Ação |
|---------|------|
| Migration | Criar RPC `get_custos_data` |
| `src/hooks/useCustosDashboard.ts` | Criar |
| `src/components/custos/FaturamentoCard.tsx` | Editar (props reais) |
| `src/components/custos/TicketMedioCard.tsx` | Editar (props reais) |
| `src/components/custos/RoasCard.tsx` | Editar (props reais) |
| `src/pages/ComercialCustos.tsx` | Editar (orquestrar hook + props) |

