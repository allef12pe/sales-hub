

# Padronizar Exibição de Valor no Card Faturamento Total

## Mudança
Replicar o mesmo padrão do `FaturamentoLiquidoCard` no `FaturamentoCard`: exibir "R$" em uma linha separada acima do valor numérico, em vez de usar `formatCurrency` que coloca tudo junto.

## Alteração em `src/components/custos/FaturamentoCard.tsx`
Substituir a linha 22 que usa `formatCurrency(faturamento)` por:
```tsx
<>
  <span className="block text-xs sm:text-sm font-medium text-muted-foreground">R$</span>
  {faturamento.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
</>
```

Também ajustar o `mb-6` para `mb-1` seguido de espaçamento adequado antes da barra de progresso (como no FaturamentoLiquidoCard que usa `mt-3` na barra).

| Arquivo | Ação |
|---------|------|
| `src/components/custos/FaturamentoCard.tsx` | Editar exibição do valor |

