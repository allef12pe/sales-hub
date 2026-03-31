

# Refinamentos da Sidebar

## Mudanças

### 1. Borda cinza em subitens folha inativos (`LeafItem`)
Adicionar `border-l-2 border-muted-foreground/20` nos itens folha que **não** estão ativos, para que todos tenham a borda lateral visível (cinza claro quando inativo, amarela quando ativo). Referência: imagem do usuário.

### 2. Botão de minimizar o Secondary Panel
Adicionar um botão (ícone `PanelLeftClose`/`PanelLeft`) no topo do painel secundário que permite colapsar/expandir. Estado controlado via `useState` em `AppSidebar`. Quando minimizado, o painel fica oculto (width 0) mas o Icon Rail continua visível.

### 3. Background mais forte nos itens pai ativos
Alterar de `bg-primary/15` para `bg-primary/90 text-primary-foreground font-bold` nos `ParentItem` ativos, garantindo destaque forte com texto escuro/preto.

## Detalhes técnicos

| Arquivo | Ação |
|---------|------|
| `src/components/AppSidebar.tsx` | Todas as 3 mudanças |

### LeafItem (linhas 47-52)
```
// inativo: adicionar border-l-2 border-muted-foreground/20
// ativo: manter border-l-2 border-primary (sem mudança)
```

### ParentItem (linhas 81-85)
```
// ativo: bg-primary/90 text-primary-foreground font-bold
// (antes: bg-primary/15 text-sidebar-foreground)
```

### SecondaryPanel (linha 121)
- Adicionar estado `collapsed` e botão toggle no header
- Condicionar renderização com transição de largura

