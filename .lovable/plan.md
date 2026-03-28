

# Adicionar Card de Faturamento com Estorno

## Resumo
- O card **Faturamento Total** existente passa a somar apenas WONs com valor positivo (vendas brutas)
- Novo card **Faturamento Atual** soma todos os valores (positivos e negativos), refletindo estornos
- Ambos respeitam a regra do Sinal

## Alterações

### 1. Migration — Alterar RPC `get_custos_data`
Adicionar coluna `faturamento_liquido` que soma TODOS os valores da CTE `valid_wons` (positivos + negativos). Alterar `faturamento_total` para filtrar apenas `WHERE valor > 0`.

### 2. Hook `useCustosDashboard.ts`
Adicionar campo `faturamento_liquido` na interface e no mapeamento.

### 3. Novo componente `FaturamentoLiquidoCard.tsx`
Card similar ao FaturamentoCard mostrando "Faturamento Atual" com o valor líquido (com estornos). Incluir a barra de progresso contra a meta e indicação visual do valor de estorno.

### 4. `ComercialCustos.tsx`
- Alterar grid de 3 para 4 colunas (`md:grid-cols-4`)
- Adicionar o novo card ao lado do FaturamentoCard existente
- Passar `faturamento_liquido` como prop

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Alterar RPC `get_custos_data` |
| `src/hooks/useCustosDashboard.ts` | Adicionar `faturamento_liquido` |
| `src/components/custos/FaturamentoLiquidoCard.tsx` | Criar |
| `src/pages/ComercialCustos.tsx` | Adicionar novo card ao grid |

