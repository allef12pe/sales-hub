

# Separar Páginas Comerciais em Componentes Independentes

## Problema
Hoje existe um único `ComercialDashboard.tsx` que serve as 3 rotas (leads, custos, atendimento) e diferencia o conteúdo via `location.pathname`. Isso mistura dados e lógica de páginas distintas num só arquivo, dificultando a manutenção e a evolução independente de cada página.

## Solução
Criar 3 páginas separadas + 1 componente de layout compartilhado (apenas header com título e abas).

## Estrutura

```text
src/
  components/comercial/
    ComercialPageLayout.tsx    ← NOVO (header + tabs compartilhados)
  pages/
    ComercialLeads.tsx         ← NOVO (gráficos e analytics de Leads)
    ComercialCustos.tsx        ← NOVO (placeholder, pronto para gráficos próprios)
    ComercialAtendimento.tsx   ← NOVO (placeholder, pronto para gráficos próprios)
    ComercialDashboard.tsx     ← REMOVIDO
```

## Detalhes

### 1. `ComercialPageLayout.tsx` — Layout compartilhado
- Recebe `title` (string) e `children` por aba (`dashboardContent`, `analyticsContent`, `comparacaoContent`)
- Renderiza o header (título à esquerda, abas à direita) e a barra de filtros
- Padrão visual idêntico ao atual

### 2. `ComercialLeads.tsx`
- Usa `ComercialPageLayout` com título "Métricas de Leads"
- Aba Dashboards: KPIs de leads + FunnelChart + ClassificationMatrix + VolumeChart + SeasonalityHeatmap + TopCampaigns + RevenueDonut
- Aba Analytics: `<AnalyticsLeads />`
- Aba Comparação: placeholder

### 3. `ComercialCustos.tsx`
- Usa `ComercialPageLayout` com título "Métricas de Custos"
- Aba Dashboards: KPIs de custos + placeholder "Em breve"
- Aba Analytics: placeholder
- Aba Comparação: placeholder

### 4. `ComercialAtendimento.tsx`
- Usa `ComercialPageLayout` com título "Métricas de Atendimento"
- Aba Dashboards: KPIs de atendimento + placeholder "Em breve"
- Aba Analytics: placeholder
- Aba Comparação: placeholder

### 5. `App.tsx` — Atualizar rotas
```text
/dashboards/comercial/leads       → <ComercialLeads />
/dashboards/comercial/custos      → <ComercialCustos />
/dashboards/comercial/atendimento → <ComercialAtendimento />
```

## Arquivos
- **Criar**: `ComercialPageLayout.tsx`, `ComercialLeads.tsx`, `ComercialCustos.tsx`, `ComercialAtendimento.tsx`
- **Editar**: `App.tsx` (rotas)
- **Remover**: `ComercialDashboard.tsx`

