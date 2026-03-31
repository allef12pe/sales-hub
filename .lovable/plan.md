

# Redesign: Dual Sidebar (estilo Supabase)

## Conceito
Substituir a sidebar atual por duas sidebars lado a lado:

1. **Sidebar Principal (icon rail)** - Sempre visivel, estreita (~56px), mostra apenas icones: Home, Comercial, Perfil, e o trigger de colapso. Expande ao hover mostrando labels.
2. **Sidebar Secundaria (painel de conteudo)** - Aparece ao lado direito da principal quando um item com subitens e selecionado (ex: Comercial). Mostra a arvore de navegacao completa daquele modulo.

```text
┌────────┐┌──────────────────┐┌─────────────────────────┐
│ Icon   ││ Secondary Panel  ││                         │
│ Rail   ││ (when active)    ││     Main Content        │
│        ││                  ││                         │
│ 🏠     ││ Funil            ││                         │
│ 📊     ││ Pré-Vendas       ││                         │
│        ││   Gerencial      ││                         │
│        ││     Métricas...  ││                         │
│        ││   Individual     ││                         │
│        ││ Closers          ││                         │
│        ││   Gerencial      ││                         │
│        ││   Individual     ││                         │
│        ││                  ││                         │
│ 👤     ││                  ││                         │
│ ≡      ││                  ││                         │
└────────┘└──────────────────┘└─────────────────────────┘
```

## Mudancas

### 1. `src/components/AppLayout.tsx`
- Remover `SidebarProvider` do shadcn (nao sera mais usado como wrapper unico)
- Criar layout com dois paineis: icon rail fixo + painel secundario condicional
- O icon rail e sempre visivel (~56px de largura fixa)
- O painel secundario (~220px) aparece quando `activeSection` nao e null (ex: "comercial")
- O conteudo principal ocupa o espaco restante com `flex-1`

### 2. `src/components/AppSidebar.tsx` → Refatorar completamente
- **IconRail**: Componente vertical fixo com:
  - Logo (icon) no topo
  - Botoes de icone: Home (navega direto), Comercial (abre painel secundario)
  - Footer: Perfil (popover) e toggle do painel secundario
  - Ao passar o mouse sobre o rail, mostra tooltip com o nome
  - Item ativo destacado com borda lateral esquerda ou fundo sutil
- **SecondaryPanel**: Componente que renderiza a arvore de navegacao do modulo selecionado
  - Titulo do modulo no topo (ex: "Comercial")
  - Itens com a mesma hierarquia atual (Funil, Pre-Vendas > Gerencial > Metricas..., Closers > ...)
  - Itens folha com border-l no ativo
  - Itens pai com collapsible + chevron
  - Fecha ao clicar em Home ou no toggle

### 3. `src/components/ui/sidebar.tsx`
- Nenhuma mudanca necessaria (os componentes internos do painel secundario serao nativos div/nav, sem depender do SidebarProvider do shadcn)

### 4. Comportamento
- **Desktop**: Icon rail sempre visivel. Clicar em "Comercial" abre/fecha o painel secundario. Clicar em "Home" fecha o painel e navega.
- **Mobile**: Icon rail vira um hamburger menu que abre um Sheet com a navegacao completa (rail + items)
- **Perfil**: Mantem popover com opcao "Sair", sem mudanca de estilo

### 5. Estilos
- Icon rail: `bg-sidebar`, border-r sutil, items centralizados
- Item ativo no rail: borda lateral esquerda amarela (primary) ou fundo sutil
- Painel secundario: `bg-sidebar` mais claro ou mesmo tom, border-r
- Itens folha ativos: `border-l-2 border-primary` (mantido)
- Itens pai ativos no painel: `bg-primary/10` com texto bold (tom mais sutil que antes)
- Transicao suave ao abrir/fechar painel secundario

## Arquivos

| Arquivo | Acao |
|---------|------|
| `src/components/AppLayout.tsx` | Refatorar layout para dual-sidebar |
| `src/components/AppSidebar.tsx` | Reescrever com IconRail + SecondaryPanel |

