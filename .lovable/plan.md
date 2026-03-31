

# Fix: Botão X do filtro SDR não limpa seleção

## Problema
O ícone X no botão do filtro de SDRs não limpa a seleção porque o `PopoverTrigger` intercepta o clique mesmo com `stopPropagation`. Além disso, os badges individuais (com X para remover) só aparecem quando há 2+ SDRs selecionados — devem aparecer também com 1.

## Mudanças

### `src/components/comercial/AtendimentoFilters.tsx`

1. **Corrigir o X no botão**: Adicionar `e.preventDefault()` junto ao `e.stopPropagation()` no onClick do ícone X (linha 76) para impedir que o Popover capture o evento.

2. **Mostrar badge com 1 SDR selecionado**: Alterar a condição de `selectedSdrIds.length > 1` para `selectedSdrIds.length >= 1` (linha 126), para que o badge com X apareça mesmo com apenas 1 SDR selecionado.

## Arquivo

| Arquivo | Ação |
|---------|------|
| `src/components/comercial/AtendimentoFilters.tsx` | Adicionar `preventDefault` no X e mostrar badges com 1+ selecionados |

