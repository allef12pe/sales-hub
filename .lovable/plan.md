

# Redesign Visual da Sidebar - Hierarquia Clara

## Resumo
Atualizar o estilo da sidebar para diferenciar visualmente itens "pai" (que possuem filhos) de itens "folha" (sem filhos):

- **Itens pai** (Comercial, Pre-Vendas, Closers, Gerencial): estado ativo com fundo highlight arredondado (`bg-primary/15 rounded-md`) + chevron indicando expansao
- **Itens folha** (Home, Funil, Individual, Metricas de Leads, etc.): estado ativo com borda lateral esquerda amarela (`border-l-2 border-primary`) como ja existe hoje

## Hierarquia e Estilos

```text
Home                          → folha  → border-l ativo
Comercial          [chevron]  → pai    → bg highlight ativo
  Funil                       → folha  → border-l ativo
  Pre-Vendas       [chevron]  → pai    → bg highlight ativo
    Gerencial      [chevron]  → pai    → bg highlight ativo
      Metricas de Leads       → folha  → border-l ativo
      Metricas de Atendimento → folha  → border-l ativo
      Custos                  → folha  → border-l ativo
      Weekly                  → folha  → border-l ativo
    Individual                → folha  → border-l ativo
  Closers          [chevron]  → pai    → bg highlight ativo
    Gerencial      [chevron]  → pai    → bg highlight ativo
      ...folhas               → folha  → border-l ativo
    Individual                → folha  → border-l ativo
```

## Mudancas Tecnicas

### `src/components/AppSidebar.tsx`

1. **Importar** `ChevronDown` de `lucide-react`
2. **Novas constantes de estilo**:
   - `parentActiveStyle`: `"bg-primary/15 text-sidebar-foreground font-semibold rounded-md"`
   - `parentInactiveStyle`: `"text-muted-foreground font-normal rounded-md"`
   - `leafActiveStyle`: `"text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"` (manter atual)
3. **Itens pai** (Comercial, Pre-Vendas, Closers, Gerencial):
   - Trocar `activeStyle` por `parentActiveStyle`
   - Trocar `menuBtnBase` por `"hover:bg-sidebar-accent/50 rounded-md"`
   - Adicionar `<ChevronDown>` com `transition-transform` que rotaciona quando aberto
4. **Itens folha** (SubNavLink, Home, Individual, Funil):
   - Manter estilo `border-l-2 border-primary` no estado ativo (sem mudanca)
5. **Indentacao**: manter a progressao atual com `ml-2` e `ml-4`
6. **Popover colapsado**: aplicar mesmos estilos arredondados nos itens pai

## Arquivos

| Arquivo | Acao |
|---------|------|
| `src/components/AppSidebar.tsx` | Adicionar ChevronDown nos pais, separar estilos pai vs folha, aplicar bg highlight nos pais ativos |

