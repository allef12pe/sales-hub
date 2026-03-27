

# Aperfeiçoar Seasonality Metrics + Granularidade no Volume Chart

## Resumo
Substituir o heatmap estático do Seasonality por um **BarChart** (Recharts) com toggle Horário/Período e seletor de granularidade (Dia/Semana/Mês). Adicionar o mesmo seletor de granularidade ao VolumeChart. Ambos exibem o total abaixo de cada barra no eixo X.

## 1. Reescrever `SeasonalityHeatmap.tsx`

- Remover toda a lógica de heatmap (grid, INTENSITY_CLASSES, MOCK_HEATMAP)
- Manter toggle **Horário** / **Período**
- Adicionar seletor de granularidade: **Dia**, **Semana**, **Mês** (botões pequenos ao lado do toggle)

### Modo "Horário"
- BarChart com eixo X = 24 horas (00h a 23h)
- Dados mock: quantidade de leads por hora
- Total exibido abaixo da hora no eixo X (custom tick como no VolumeChart)

### Modo "Período"
- BarChart com eixo X variando conforme granularidade:
  - **Dia**: últimos 30 dias (DAY 01, DAY 02...)
  - **Semana**: últimas 12 semanas (SEM 01, SEM 02...)
  - **Mês**: últimos 6 meses (JAN, FEV...)
- Total abaixo do label no eixo X

### Estilo
- Barras com cor `hsl(var(--primary))` e opacidade gradiente
- Custom XAxis tick com valor numérico abaixo (mesmo padrão do VolumeChart)
- ChartContainer com `h-48`

## 2. Adicionar granularidade ao `VolumeChart.tsx`

- Adicionar toggle de granularidade **Dia / Semana / Mês** ao lado do subtítulo "Last 30 Days"
- Dados mock diferentes por granularidade:
  - **Dia**: dados atuais (6 pontos)
  - **Semana**: 4 pontos (SEM 1-4)
  - **Mês**: 6 pontos (JAN-JUN)
- Substituir o texto "Last 30 Days" pelo período correspondente

## Detalhes técnicos

- Ambos usam `BarChart` + `Bar` do Recharts (já disponível)
- Custom tick no XAxis renderiza `<text>` com label + `<text>` com total abaixo
- Toggle de granularidade: botões `text-[9px]` com border, mesmo estilo dos toggles existentes
- Dados mock com `useMemo` para trocar conforme granularidade/modo

## Arquivos
- **Editar**: `src/components/comercial/SeasonalityHeatmap.tsx` (reescrita completa)
- **Editar**: `src/components/comercial/VolumeChart.tsx` (adicionar granularidade)

