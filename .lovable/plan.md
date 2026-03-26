

# Dashboard Comercial — Navegação Interna e Layout (Revisado)

## Resumo
Transformar o placeholder `ComercialDashboard` em um layout com abas internas (Dashboards / Analytics / Comparação), barra de filtros e grid de KPIs. A navegação entre Leads, Custos e Atendimento já existe no sidebar — o header interno terá apenas as 3 abas de visualização.

## Arquivos a Criar/Modificar

### 1. `src/pages/ComercialDashboard.tsx` (reescrever)
- Detecta a sub-página via `useLocation` (`/leads`, `/custos`, `/atendimento`) para exibir título dinâmico ("Métricas de Leads", "Métricas de Custos", "Métricas de Atendimento")
- Abas internas com Shadcn `Tabs`: **Dashboards** (ativo por padrão), **Analytics** (placeholder), **Comparação** (placeholder)
- Renderiza `ComercialFilters` + grid de `KpiCard` dentro da tab "Dashboards"
- Seção "Performance & Classificação" com placeholders visuais

### 2. `src/components/comercial/ComercialFilters.tsx` (criar)
- Barra horizontal com 3 dropdowns usando Shadcn `Select`:
  - Sazonalidade (Q1 2024, Q2 2024, etc.)
  - Período (Últimos 7 dias, 30 dias, etc.)
  - Time (Time Alpha, SDR Team A, etc.)
- Dados fictícios hardcoded

### 3. `src/components/comercial/KpiCard.tsx` (criar)
- Card reutilizável: título, valor numérico grande, subtítulo, badge de variação (%), borda superior colorida
- Props tipadas: `title`, `value`, `subtitle`, `change`, `changeType` (positive/negative), `borderColor`

### 4. `src/App.tsx` (sem alteração)
- Rotas `/dashboards/comercial/leads`, `/custos`, `/atendimento` já existem

## Detalhes Técnicos

```text
Estrutura da página:
┌─────────────────────────────────────────────────┐
│ Métricas de [Leads|Custos|Atendimento]          │
│ (título dinâmico baseado na rota)               │
├─────────────────────────────────────────────────┤
│ [Dashboards*] [Analytics] [Comparação]          │
├─────────────────────────────────────────────────┤
│ Sazonalidade ▼  |  Período ▼  |  Time ▼        │
├─────────────────────────────────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐   │
│ │LEADS │ │SUCC. │ │SQL   │ │AVG   │ │DISC. │   │
│ │12,482│ │18.4% │ │32.1% │ │R$45k │ │24.8% │   │
│ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘   │
├─────────────────────────────────────────────────┤
│ Performance & Classificação (placeholders)      │
└─────────────────────────────────────────────────┘

Navegação entre sub-páginas → Sidebar (já implementado)
Navegação entre views → Tabs internas (Dashboards/Analytics/Comparação)
```

