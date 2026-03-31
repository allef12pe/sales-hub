

# Controle do Painel Secundário: 3 Modos (estilo Supabase)

## Resumo
Substituir o toggle simples (collapsed/expanded) do painel secundário por 3 modos de exibição, acessíveis via popover no botão de minimizar:

1. **Expandido** - Sempre aberto
2. **Colapsado** - Sempre fechado (mostra apenas o botão de expandir)
3. **Expandir ao passar o mouse** (padrão) - Fica colapsado mas expande ao hover

## Mudanças

### `src/components/AppSidebar.tsx`

1. **Novo tipo de modo**: Criar `type PanelMode = "expanded" | "collapsed" | "hover"` e substituir o `secondaryCollapsed: boolean` por `panelMode` com estado inicial `"hover"`.

2. **SecondaryPanel**: Receber `panelMode` e `onSetMode` ao invés de `collapsed`/`onToggleCollapse`:
   - `"expanded"`: sempre mostra o painel completo (w-56)
   - `"collapsed"`: mostra apenas a barra fina (w-10) com botão
   - `"hover"`: mostra barra fina por padrão, mas ao `onMouseEnter` no container expande para w-56, e ao `onMouseLeave` colapsa novamente

3. **Popover no botão de colapso**: Substituir o botão simples por um `Popover` que exibe as 3 opções em português:
   - "Expandido"
   - "Colapsado" 
   - "Expandir ao passar o mouse"
   
   Cada opção com um indicador visual (bullet/check) mostrando o modo ativo.

4. **Lógica de hover**: No modo `"hover"`, usar `useState` local `hovered` no `SecondaryPanel`, com `onMouseEnter`/`onMouseLeave` no container wrapper para controlar a expansão com transição suave.

5. **Transição suave**: Usar `transition-all duration-200` na largura do painel para animar entre estados.

## Arquivo

| Arquivo | Ação |
|---------|------|
| `src/components/AppSidebar.tsx` | Substituir toggle por 3 modos com popover de seleção |

