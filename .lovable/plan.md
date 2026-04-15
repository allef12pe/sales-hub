

# Fix: Tooltip dos ícones da Sidebar ficando atrás do conteúdo da página

## Problema
Os tooltips do Icon Rail (Home, Leads, etc.) ficam parcialmente cobertos por elementos da página porque o `z-50` do `TooltipContent` não é suficiente para garantir prioridade visual.

## Solução

### `src/components/ui/tooltip.tsx`
- Alterar a classe do `TooltipContent` de `z-50` para `z-[9999]`
- Isso garante que os tooltips sempre fiquem acima de qualquer outro elemento da aplicação

Mudança de 1 palavra em 1 arquivo.

