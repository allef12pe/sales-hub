

# Criar Rota /comercial/funil e Mover Gráficos

## Resumo
Criar uma nova página `/comercial/funil` que receberá 5 componentes atualmente em `/comercial/prevendas/gerencial/custos`: ROAS, Faturamento Total, Faturamento Atual, Ticket Médio e Leads por Campanha. A página terá filtros de Período, Campanha, Conjunto e Anúncio.

## Alterações

### 1. Nova página `src/pages/ComercialFunil.tsx`
- Filtros: PeriodFilter + selects de Campanha/Conjunto/Anúncio (reutilizar `CustosFilters` sem o filtro de Closer, ou criar filtro simplificado)
- Hooks: `useMetaAds`, `useCustosDashboard`
- Grid com os 4 cards (ROAS, Faturamento Total, Faturamento Atual, Ticket Médio) + LeadsCampanhaChart
- Usar `ComercialPageLayout` como wrapper

### 2. Editar `src/pages/ComercialCustos.tsx`
- Remover imports e renderização de: `RoasCard`, `FaturamentoCard`, `FaturamentoLiquidoCard`, `TicketMedioCard`, `LeadsCampanhaChart`
- Manter apenas: `CustoCampanhaChart`, `CustoLeadsQualChart`, `CustoRaRrWonChart`
- Remover métricas de comparação relacionadas (roas, faturamento, ticket_medio, leads_campanha)

### 3. Editar `src/App.tsx`
- Adicionar rota `/comercial/funil` apontando para `ComercialFunil`

### 4. Editar `src/components/AppSidebar.tsx`
- Adicionar link "Funil" no menu Comercial (nível raiz do Comercial, não dentro de Pré-Vendas)
- Adicionar no popover collapsed também

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/pages/ComercialFunil.tsx` | Criar |
| `src/pages/ComercialCustos.tsx` | Remover 5 componentes |
| `src/App.tsx` | Adicionar rota |
| `src/components/AppSidebar.tsx` | Adicionar nav link |

