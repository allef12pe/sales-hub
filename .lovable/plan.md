

# Página de Detalhe Individual do SDR — Performance Center

## Resumo
Criar uma página de detalhe individual acessível ao clicar em um SDR na lista `/comercial/prevendas/individual`. A página replica o design das imagens fornecidas com mock data, contendo:

1. **Header do perfil**: Avatar, nome, cargo, time, status (ACTIVE), tempo de empresa, badge "Top Performer"
2. **Metas Trimestrais**: Cards com barras de progresso para RR (meta/realizado), RA, Assistência Qualificada e No-Show Rate (com limite máximo)
3. **Indicadores do Mês Atual**: 7 KPI cards (RR, RA, No-Show, Assistência, Ligações, T. Médio Ag., T. Médio 1º C.) com variações percentuais coloridas
4. **Filtros de período**: Date range picker + dropdown Equipes + dropdown Canais
5. **KPIs do período filtrado**: Mesmos 7 indicadores mas com dados do período selecionado
6. **Efetividade de Contato**: Card com porcentagem grande + subtítulo "ALCANÇADOS VS TOTAL" + ícone donut
7. **Conversão Leads**: Barra de progresso Convertidos/Não Convertidos com porcentagens
8. **Taxa de No-Show**: Porcentagem + indicador "ACIMA/ABAIXO DO LIMITE" + Oportunidade Perdida (R$)
9. **Performance Histórica**: AreaChart com curvas suaves (RA amarelo, RR verde) — 6 meses
10. **Histórico RR vs No-show**: Line chart com curvas suaves (RR verde, No-Show rosa) — 6 meses
11. **Análise de Tempos Médios**: Line chart 3 séries (Agendamento amarelo, 1º Contato verde, Fechamento azul) — 6 meses

## Plano

### 1. Criar página `SdrIndividualDetail.tsx`
- Recebe o `id` do SDR via URL param (`:id`)
- Busca o SDR mock pelo id
- Renderiza todas as seções descritas acima com mock data
- Layout responsivo com grid

### 2. Criar componentes auxiliares (dentro do arquivo ou inline)
- `ProfileHeader`: avatar + info + metas trimestrais com barras de progresso coloridas (verde normal, amarelo se acima da meta, vermelho para no-show)
- `MonthlyKpiCards`: grid de 7 cards com ícones de tendência
- `PeriodFilters`: date range + dropdowns
- `PeriodKpiCards`: mesma estrutura dos mensais
- `EfetividadeCard`: porcentagem grande + ícone donut circular
- `ConversaoLeadsCard`: barra de progresso horizontal
- `NoShowRateCard`: taxa + limite + oportunidade perdida
- `PerformanceHistoricaChart`: AreaChart com type="natural" (RA/RR)
- `HistoricoRrNoShowChart`: LineChart com type="natural" (RR/No-Show)
- `TemposMediosChart`: LineChart com type="natural" (3 séries)

### 3. Adicionar rota no App.tsx
- `/comercial/prevendas/individual/:id` → `SdrIndividualDetail`

### 4. Atualizar `IndividualListPage` para navegação
- Ao clicar em um item, navegar para `/comercial/prevendas/individual/:id`
- Passar um prop `basePath` para tornar o componente genérico (Pré-Vendas vs Closers)

### 5. Atualizar `PreVendasIndividual.tsx`
- Passar `basePath="/comercial/prevendas/individual"` ao `IndividualListPage`

## Mock Data
- SDR "Lucas Almeida": RR 42/50, RA 58/60, Assistência 12/15, No-Show 12%/15% max
- Mês atual: RR 142 (+12%), RA 194 (+5%), No-Show 14% (-2%), etc.
- Performance histórica: 6 pontos (Jan-Jun) para cada série

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/pages/SdrIndividualDetail.tsx` | Criar página completa com todos os componentes |
| `src/App.tsx` | Adicionar rota `/comercial/prevendas/individual/:id` |
| `src/components/individual/IndividualListPage.tsx` | Adicionar prop `basePath` e navegação ao clicar |
| `src/pages/PreVendasIndividual.tsx` | Passar `basePath` |
| `src/pages/CloserIndividual.tsx` | Passar `basePath` (para futura página de detalhe closer) |

