

# Expandir painel secundário ao hover no Icon Rail

## Mudança
Quando o `panelMode` é `"hover"`, o painel secundário deve expandir não apenas ao passar o mouse sobre ele, mas também ao passar sobre o Icon Rail (barra de ícones à esquerda).

## Solução
Elevar o estado `hovered` para o componente pai (`AppSidebar`) e aplicar `onMouseEnter`/`onMouseLeave` no container `div` que envolve **ambos** `IconRail` e `SecondaryPanel`, em vez de apenas no `SecondaryPanel`.

### `src/components/AppSidebar.tsx`

1. **Mover estado `hovered`** do `SecondaryPanel` para `AppSidebar` (linha ~374) e criar `sidebarHovered` state.

2. **Aplicar hover no wrapper desktop** (linha 416): adicionar `onMouseEnter`/`onMouseLeave` no `div.hidden.md:flex` que contém ambos os painéis.

3. **Passar `hovered` como prop** para `SecondaryPanel` em vez de ele gerenciar internamente. Remover `onMouseEnter`/`onMouseLeave` do div interno do `SecondaryPanel`.

### Detalhe técnico

```
// AppSidebar (desktop wrapper, linha 416)
<div
  className="hidden md:flex h-screen sticky top-0"
  onMouseEnter={() => panelMode === "hover" && setSidebarHovered(true)}
  onMouseLeave={() => panelMode === "hover" && setSidebarHovered(false)}
>
  <IconRail ... />
  {showSecondary && <SecondaryPanel ... hovered={sidebarHovered} />}
</div>

// SecondaryPanel: recebe `hovered` como prop, remove useState interno
```

| Arquivo | Ação |
|---------|------|
| `src/components/AppSidebar.tsx` | Elevar estado hover para wrapper desktop |

