

# Analytics Condicionado à Seleção de SDRs

## Resumo
A aba Analytics só exibirá dados quando houver SDR(s) selecionado(s). Cada SDR terá seus próprios dados mock de analytics. A navegação para Analytics acontece tanto pelo clique na aba quanto pelo botão "Visualizar Métricas".

## Mudanças

### 1. `PersonData` — Adicionar dados de analytics ao tipo
Extender a interface `PersonData` com um campo opcional `analytics` contendo os dados individuais (conversão, volumes, tempos, custos, ROI, efetividade). Cada SDR mock em `PreVendasIndividual.tsx` receberá valores diferentes.

### 2. `SdrAnalyticsDashboard.tsx` — Receber props em vez de mock estático
- Aceitar prop `selectedPeople: PersonData[]`
- Se `selectedPeople` estiver vazio, exibir estado vazio ("Selecione um SDR na aba Seleção")
- Se houver seleção, agregar/promediar os dados dos selecionados para exibir nos cards
- Quando 1 SDR: exibir dados dele diretamente
- Quando N SDRs: exibir soma/média conforme a métrica

### 3. `IndividualMetricsPage.tsx` — Conectar seleção ao analytics
- Mudar `analyticsContent` de `ReactNode` para uma render function: `analyticsRenderer?: (selectedPeople: PersonData[]) => ReactNode`
- No botão "Visualizar Métricas": ao clicar, muda `activeTab` para `"analytics"`
- Na aba Analytics: passar as pessoas selecionadas (filtradas pelo `Set<string>`) para o renderer

### 4. `PreVendasIndividual.tsx` — Passar o renderer
- Trocar `analyticsContent={<SdrAnalyticsDashboard />}` por `analyticsRenderer={(people) => <SdrAnalyticsDashboard selectedPeople={people} />}`
- Adicionar dados mock de analytics distintos para cada SDR

## Arquivos

| Arquivo | Acao |
|---------|------|
| `src/components/individual/PersonCard.tsx` | Adicionar tipo `SdrAnalyticsData` ao `PersonData` |
| `src/components/individual/SdrAnalyticsDashboard.tsx` | Receber `selectedPeople` como prop, agregar dados, estado vazio |
| `src/components/individual/IndividualMetricsPage.tsx` | Trocar `analyticsContent` por `analyticsRenderer`, botão navega para aba |
| `src/pages/PreVendasIndividual.tsx` | Dados mock de analytics por SDR, usar `analyticsRenderer` |

