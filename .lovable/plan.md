

# Reformulação do Menu Lateral

## Resumo
Refinar a sidebar para ficar mais minimalista: logo melhor com tratamento para colapso, largura reduzida, subitens sem recuo, e sem setas de expansão.

## Alterações

### 1. Logo — copiar assets do 12P Access Hub
- Copiar `portal-dozepe-icon.png` (ícone para modo colapsado) e `Screenshot_2-removebg-preview.png` (logo completa para modo expandido) do projeto [12P Access Hub](/projects/7f05a4c4-bafc-405e-9ebf-b569ce2c2fdc)
- No header da sidebar: exibir a logo completa quando expandida e o ícone quando colapsada, usando `object-contain` para evitar deformação
- Ambas as imagens com transição suave de opacidade

### 2. Largura da sidebar — reduzir
- Em `src/components/ui/sidebar.tsx`, alterar `SIDEBAR_WIDTH` de `"16rem"` para `"13rem"` (208px) — mais compacta e minimalista
- Manter `SIDEBAR_WIDTH_ICON` em `"3rem"`

### 3. Subitens sem recuo
- No `SidebarMenuSub` e `SidebarMenuSubButton`, remover o padding-left extra que cria o recuo visual
- Subitens ficam alinhados verticalmente, um abaixo do outro, sem indentação

### 4. Remover setas (ChevronDown)
- Remover todos os ícones `ChevronDown` dos itens colapsáveis (Dashboards e Comercial)
- Os grupos continuam funcionando como `Collapsible`, apenas sem indicador visual de seta

### 5. `src/components/AppSidebar.tsx` — ajustes gerais
- Importar as duas logos (completa + ícone)
- Header com posicionamento relativo e transição entre as duas imagens
- Remover `ChevronDown` dos imports e do JSX
- Subitens: usar classes customizadas para zerar o padding-left do `SidebarMenuSub`

## Arquivos Modificados
- `src/components/AppSidebar.tsx` — logo, remoção de setas, estrutura de subitens
- `src/components/ui/sidebar.tsx` — reduzir `SIDEBAR_WIDTH`
- Copiar 2 assets do projeto 12P Access Hub

