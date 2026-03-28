

# Corrigir Cor do Texto nos Tooltips dos Gráficos de Custos

## Problema
Nos gráficos "Custo por RA/RR/WON" e "Custo por Leads Qualificadas", o texto do tooltip aparece em preto sobre fundo escuro, dificultando a leitura.

## Solução
Adicionar `color: "hsl(var(--muted-foreground))"` (cinza) ao `contentStyle` do `<Tooltip>` e `itemStyle` / `labelStyle` nos dois componentes. Também verificar o `CustoCampanhaChart` para consistência.

## Arquivos

| Arquivo | Mudança |
|---------|---------|
| `src/components/custos/CustoRaRrWonChart.tsx` | Adicionar `color` no `contentStyle` do Tooltip |
| `src/components/custos/CustoLeadsQualChart.tsx` | Adicionar `color` no `contentStyle` do Tooltip |
| `src/components/custos/CustoCampanhaChart.tsx` | Verificar e alinhar se necessário |

