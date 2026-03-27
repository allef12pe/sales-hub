

# Popover Menu ao Clicar no Ícone (Sidebar Collapsed)

## Problema
Quando a sidebar está minimizada (modo `icon`), os subitens do menu ficam ocultos dentro de `CollapsibleContent` e não há como acessá-los.

## Solução
Quando `collapsed === true`, substituir o `Collapsible` por um **Popover** (ou `DropdownMenu`) que abre ao clicar no ícone. O popover exibe a árvore completa de subitens no estilo da imagem de referência: fundo escuro, texto claro, com a hierarquia visível.

## Alterações em `src/components/AppSidebar.tsx`

### Para o item "Comercial" (quando collapsed):
- Envolver o `SidebarMenuButton` com ícone `BarChart3` em um `Popover` (de `@/components/ui/popover`)
- O `PopoverContent` renderiza a árvore de navegação completa:
  - Título "DASHBOARDS" (ou "COMERCIAL") em uppercase como label
  - Links: Pré-Vendas > Gerencial (Métricas de Leads, Atendimento, Custos, Weekly) + Individual
  - Links: Closers > Gerencial (Oportunidades, Follow, Custos, Weekly) + Individual
- Ao clicar em qualquer link, o popover fecha e navega para a rota

### Para o item "Home" (quando collapsed):
- Já funciona via tooltip, sem mudança necessária

### Lógica condicional:
```
if (collapsed) → renderiza Popover com menu completo
else → renderiza Collapsible (comportamento atual)
```

### Estilo do Popover:
- `side="right"`, `align="start"`, `sideOffset={8}`
- Background escuro (`bg-sidebar`), texto `text-sidebar-foreground`
- Itens com hover, padding e indentação para refletir hierarquia
- Labels de seção em `text-[10px] uppercase tracking-widest text-muted-foreground`

## Arquivos
- **Editar**: `src/components/AppSidebar.tsx`

