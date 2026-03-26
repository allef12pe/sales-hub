

# Refinamento Visual do Sidebar — Negrito, Animação e Gradiente Hierárquico

## Resumo
Três ajustes no sidebar: texto em negrito nos itens selecionados, animação suave ao abrir/fechar grupos colapsáveis, e gradiente amarelo com intensidade crescente por nível de profundidade.

## Alterações

### 1. `src/components/AppSidebar.tsx`

**Negrito nos itens selecionados:**
- Adicionar `font-bold` (ao invés de `font-medium`) em todas as classes de itens ativos — tanto nos `activeClassName` dos NavLinks quanto nas classes condicionais dos itens pai.

**Gradiente hierárquico mais intenso nos filhos:**
- Nível 1 — Dashboards (pai): `from-primary/40` (amarelo vívido, mais claro)
- Nível 2 — Comercial (subitem): `from-primary/50` (amarelo mais escuro)
- Nível 3 — Métricas de X (subitem final): `from-primary/60` (amarelo ainda mais escuro/saturado)

**Animação de abrir/fechar:**
- Envolver os `CollapsibleContent` com classes de transição. Usar as animações `accordion-down` / `accordion-up` já definidas no projeto (via Radix Collapsible que suporta `--radix-collapsible-content-height`).
- Adicionar nas duas `CollapsibleContent`: `className="data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up overflow-hidden"`

### Arquivo modificado
- `src/components/AppSidebar.tsx`

