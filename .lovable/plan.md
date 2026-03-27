

# Filtros por Painel na Aba Comparação

## Resumo
Substituir o `FilterBar` genérico (botões estáticos de Período, Categoria, etc.) dentro de cada `DonutPanel` pelos filtros específicos da página. O `ComparacaoPaineis` passará a receber um `ReactNode` com os filtros da página e renderizará uma cópia dentro de cada painel.

## Alterações

### 1. `src/components/comercial/ComparacaoPaineis.tsx`

- Adicionar prop `panelFilters?: ReactNode` ao componente
- Remover o `FilterBar` interno (constantes `FILTERS`, `FILTERS_ROW2` e o componente `FilterBar`)
- No `DonutPanel`, substituir `<FilterBar />` por `{panelFilters}` recebido via prop
- `DonutPanel` recebe `filters?: ReactNode` e renderiza no mesmo local

### 2. Páginas que usam `ComparacaoPaineis`

Passar o componente de filtros correspondente:

- **`src/pages/ComercialLeads.tsx`**: `<ComparacaoPaineis panelFilters={<LeadsFilters />} />`
- **`src/pages/ComercialAtendimento.tsx`**: `<ComparacaoPaineis panelFilters={<AtendimentoFilters />} />`
- **`src/pages/ComercialCustos.tsx`**: `<ComparacaoPaineis panelFilters={<CustosFilters />} />`

Cada painel (A e B) terá sua própria instância dos filtros, permitindo comparação com filtros independentes.

## Arquivos
- **Editar**: `src/components/comercial/ComparacaoPaineis.tsx`
- **Editar**: `src/pages/ComercialLeads.tsx`
- **Editar**: `src/pages/ComercialAtendimento.tsx`
- **Editar**: `src/pages/ComercialCustos.tsx`

