

# Estilo de Seleção com Degradê Amarelo no Sidebar

## Resumo
Aplicar fundo com gradiente amarelo (da esquerda para a direita) nos itens selecionados do sidebar. Quando um subitem está ativo, o item pai também recebe destaque, porém com intensidade menor (mais claro no pai, mais forte no subitem).

## Alterações

### `src/components/AppSidebar.tsx`
- **Itens ativos (Home, Dashboards)**: `activeClassName` com gradiente amarelo forte: `bg-gradient-to-r from-primary/30 to-transparent text-primary font-medium`
- **Item pai "Dashboards"**: Detectar se a rota atual começa com `/dashboards` e aplicar condicionalmente o gradiente mais claro: `bg-gradient-to-r from-primary/15 to-transparent text-primary`
- **Item pai "Comercial"**: Detectar se rota começa com `/dashboards/comercial` e aplicar gradiente intermediário: `bg-gradient-to-r from-primary/20 to-transparent text-primary`
- **Subitens ativos (Métricas de Leads, etc.)**: `activeClassName` com gradiente mais intenso: `bg-gradient-to-r from-primary/35 to-transparent text-primary font-medium`
- Lógica: usar `location.pathname` para detectar se sub-rotas estão ativas e propagar o estilo "selecionado" para os pais

### Hierarquia de intensidade
```text
Dashboards (pai)      → from-primary/15  (mais claro)
  Comercial (pai)     → from-primary/20  (intermediário)
    Métricas de Leads → from-primary/35  (mais forte)
```

### Arquivos modificados
- `src/components/AppSidebar.tsx` — classes condicionais nos botões do menu

