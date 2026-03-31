

# Fix: Estilo do Botão Perfil na Sidebar

## Problema
O botão "Perfil" no footer da sidebar está herdando o estilo visual dos itens pai (com fundo primary), quando deveria ter um estilo neutro: texto branco, fundo transparente por padrão, e fundo cinza no hover e quando o popover está aberto.

## Mudança

### `src/components/AppSidebar.tsx` (linha 462)
Atualizar a classe do `SidebarMenuButton` do Perfil:

- **De**: `"hover:bg-sidebar-accent/50 text-muted-foreground rounded-lg"`
- **Para**: `"text-sidebar-foreground bg-transparent hover:bg-sidebar-accent/50 data-[state=open]:bg-sidebar-accent/50 rounded-lg transition-colors"`

Isso garante:
- Texto claro (branco) sempre visível
- Fundo transparente no estado padrão
- Fundo cinza sutil no hover e quando o popover está aberto (`data-[state=open]`)

